import test from 'node:test';
import assert from 'node:assert/strict';
import {seedAuthor,authorLabel} from '../src/lib/admin/article-editor-model.ts';
import {findSavedAuthor,publicAuthorProfiles} from '../src/lib/content/author-profile.ts';

test('public author data is changed only by explicitly saved matching profiles',()=>{
  const names=['Deepanshu Sahu','Another author'];
  assert.deepEqual(publicAuthorProfiles(names,[]),[]);
  assert.equal(findSavedAuthor(names[0],[]),undefined);
  const author={...seedAuthor('Deepanshu Sahu (SBlock)'),aliases:['Deepanshu Sahu'],title:' Founder ',bio:' Writer bio ',photo:null};
  const profiles=publicAuthorProfiles(names,[author]);
  assert.equal(profiles.length,1);
  assert.equal(profiles[0].title,'Founder');
  assert.equal(profiles[0].bio,'Writer bio');
  assert.equal(authorLabel(findSavedAuthor(names[0],[author])),'Deepanshu Sahu (SBlock)');
  assert.equal(findSavedAuthor(names[1],[author]),undefined);
  assert.equal(profiles[0].sourceName,undefined);
  assert.equal(profiles[0].aliases,undefined);
});

test('renamed authors resolve both older saved bylines and their current name',()=>{
  const author={...seedAuthor('Original'),name:'New name',gamertag:'Player',aliases:['Older name']};
  for(const name of ['Original','Older name','New name (Player)'])assert.equal(findSavedAuthor(name,[author]),author);
  assert.equal(findSavedAuthor('New name',[author]),undefined);
});
