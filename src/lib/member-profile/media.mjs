import 'server-only';
import {createHash} from 'node:crypto';
import {ProfileError,safeError} from './errors.mjs';
import {operationKey,inputHash} from './repository.mjs';
import {bounded,uuid,keys} from './validation.mjs';
import {crop,normalizeImage,signature} from './images.mjs';

export class Media {
  constructor(repository,storage,moderate,deliveryAllowed = true) { this.repository = repository; this.storage = storage; this.moderate = moderate; this.deliveryAllowed = deliveryAllowed; this.inflight = 0; }
  async cleanup(subject,id,key) {
    const r = this.repository;
    await r.call(subject,'service_role','claim_cleanup',[id,operationKey(subject,key,'claim:'+id)]);
    const asset = await r.asset(subject,id);
    if (asset?.status === 'deleted') return;
    // The committed claim prevents Save from attaching the object during deletion.
    if (!asset || asset.status !== 'delete_pending') throw new ProfileError('FORBIDDEN');
    const result = await this.storage.remove([asset.storage_key]);
    if (result.error) throw new ProfileError('SERVICE_UNAVAILABLE');
    await r.call(subject,'service_role','acknowledge_cleanup',[id,operationKey(subject,key,'ack:'+id)]);
  }
  async sweep(subject,key) {
    let pending = false;
    for (const {id} of await this.repository.cleanupCandidates(subject)) {
      try { await this.cleanup(subject,id,key); } catch { pending = true; }
    }
    return {pending};
  }
  async upload(request,subject) {
    if (!this.storage || !this.moderate) {
      console.warn('Profile upload configuration missing',Boolean(this.storage),Boolean(this.moderate));
      throw new ProfileError('SERVICE_UNAVAILABLE');
    }
    if (this.inflight >= 2) throw new ProfileError('RATE_LIMITED');
    this.inflight++;
    try { return await this.process(request,subject); } finally { this.inflight--; }
  }
  async process(request,subject) {
    const type = request.headers.get('content-type');
    if (!type?.startsWith('multipart/form-data;')) throw new ProfileError('INVALID_REQUEST');
    const bytes = await bounded(request,15728640+16384);
    let form; try { form = await new Request('http://localhost',{method:'POST',headers:{'Content-Type':type},body:bytes}).formData(); }
    catch { throw new ProfileError('INVALID_REQUEST'); }
    const fields = [...form.keys()];
    if (fields.length !== 4 || new Set(fields).size !== 4 || fields.some(k => !['file','kind','crop','requestKey'].includes(k))) throw new ProfileError('INVALID_REQUEST');
    const key = uuid(form.get('requestKey')), kind = form.get('kind'), file = form.get('file');
    if (!['avatar','character'].includes(kind) || !(file instanceof File)) throw new ProfileError('FIELD_INVALID');
    let rectangle; try { rectangle = crop(JSON.parse(form.get('crop'))); } catch (error) { if (error instanceof ProfileError) throw error; throw new ProfileError('FIELD_INVALID'); }
    if (kind === 'character' && rectangle !== null) throw new ProfileError('FIELD_INVALID');
    const max = kind === 'avatar' ? 10485760 : 15728640;
    if (!file.size || file.size > max) throw new ProfileError('FILE_TOO_LARGE');
    const input = Buffer.from(await file.arrayBuffer());
    const hash = createHash('sha256').update(JSON.stringify({kind,mime:file.type,crop:rectangle})).update(input).digest('hex');
    const r = this.repository;
    return r.uploadLock(subject,key,async () => {
      const old = await r.uploadReceipt(subject,key,hash);
      if (old.error) throw new ProfileError(old.error);
      if (old.assetId) return old;
      let assetId,stage = 'admission';
      try {
        await r.admit(subject,key,'upload_processing');
        if (signature(input) !== file.type) throw new ProfileError('FILE_UNSUPPORTED');
        // Reclaim only expired, unattached assets before checking staging/storage
        // capacity. Waiting for Save can strand an owner behind a full quota.
        stage = 'cleanup';
        await this.sweep(subject,key);
        stage = 'reservation';
        const reserved = await r.reserveUpload(subject,key,kind,file.type,file.size);
        assetId = reserved.assetId;
        stage = 'decode';
        const image = await normalizeImage(input,kind,file.type,rectangle);
        stage = 'moderation';
        const approved = await this.moderate(image.buffer);
        if (approved !== true) throw new ProfileError('MODERATION_REJECTED');
        const asset = await r.asset(subject,assetId);
        stage = 'storage';
        const uploaded = await this.storage.upload(asset.storage_key,image.buffer,{contentType:'image/webp',upsert:false});
        if (uploaded.error) throw new ProfileError('SERVICE_UNAVAILABLE');
        stage = 'finalization';
        await r.call(subject,'service_role','finalize_asset',[assetId,image.bytes,image.width,image.height,image.inputWidth,image.inputHeight,1,true,operationKey(subject,key,'finalize')]);
        const result = {assetId,kind,readyPreview:'/api/profile-media/'+assetId};
        stage = 'receipt';
        await r.uploadReceipt(subject,key,hash,result);
        return result;
      } catch (error) {
        const safe = safeError(error);
        if (safe.code === 'SERVICE_UNAVAILABLE' || safe.code === 'RATE_LIMITED') console.warn('Profile upload failed at',stage,'code',safe.code);
        // Terminal failure receipt prevents repeated expensive decode on the same key.
        await r.uploadReceipt(subject,key,hash,{error:safe.code}).catch(() => {});
        if (assetId) {
          try {
            await r.call(subject,'service_role','remove_staging',[assetId,operationKey(subject,key,'failed-remove')]);
            await this.cleanup(subject,assetId,key);
          } catch { /* Remains tracked and charged; sweep retries on the next owner Save/removal. */ }
        }
        throw safe;
      }
    });
  }
  async remove(subject,input) {
    keys(input,['assetId','requestKey']); const id = uuid(input.assetId), key = uuid(input.requestKey);
    const hash = inputHash({assetId:id});
    const old = await this.repository.apiReceipt(subject,key,'remove_staging',hash);
    if (old) return old;
    await this.repository.admit(subject,key);
    const result = await this.repository.call(subject,'service_role','remove_staging',[id,key]);
    let cleanupPending = false;
    try { await this.cleanup(subject,id,key); } catch { cleanupPending = true; }
    return this.repository.storeReceipt(subject,key,'remove_staging',hash,{...result,cleanupPending});
  }
  async deliver(subject,id) {
    if (!this.storage || !this.deliveryAllowed) throw new ProfileError('SERVICE_UNAVAILABLE');
    const key = await this.repository.call(subject,'service_role','authorize_media',[uuid(id)]);
    if (!key) throw new ProfileError('UNAVAILABLE');
    const downloaded = await this.storage.download(key);
    if (downloaded.error) throw new ProfileError('SERVICE_UNAVAILABLE');
    return new Response(downloaded.data,{headers:{'Content-Type':'image/webp','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}});
  }
}
