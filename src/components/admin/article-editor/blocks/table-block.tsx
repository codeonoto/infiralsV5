"use client";

import {PlusIcon,TrashIcon} from "@phosphor-icons/react";
import {blockLimits} from "@/lib/admin/article-editor-model";
import {AdminButton,AdminField} from "../../admin-ui";
import type {TableBlock} from "./block-types";
import b from "./blocks.module.css";

export function TableBlockEditor({block,onChange}:{block:TableBlock;onChange:(block:TableBlock)=>void}){
  const columns=block.columns,rows=block.rows;
  function setCell(rowIndex:number,columnIndex:number,value:string){
    onChange({...block,rows:rows.map((row,index)=>index===rowIndex?row.map((cell,cellIndex)=>cellIndex===columnIndex?value:cell):row)});
  }
  function setColumn(columnIndex:number,value:string){
    onChange({...block,columns:columns.map((column,index)=>index===columnIndex?value:column)});
  }
  function addColumn(){
    if(columns.length>=blockLimits.tableColumns)return;
    onChange({...block,columns:[...columns,`Column ${columns.length+1}`],rows:rows.map(row=>[...row,""])});
  }
  function removeColumn(columnIndex:number){
    if(columns.length<=1)return;
    onChange({...block,columns:columns.filter((_,index)=>index!==columnIndex),rows:rows.map(row=>row.filter((_,index)=>index!==columnIndex))});
  }
  function addRow(){
    if(rows.length>=blockLimits.tableRows)return;
    onChange({...block,rows:[...rows,columns.map(()=>"")]});
  }
  function removeRow(rowIndex:number){
    onChange({...block,rows:rows.filter((_,index)=>index!==rowIndex),highlightRows:block.highlightRows.filter(index=>index!==rowIndex).map(index=>index>rowIndex?index-1:index)});
  }
  function toggleHighlight(rowIndex:number){
    onChange({...block,highlightRows:block.highlightRows.includes(rowIndex)?block.highlightRows.filter(index=>index!==rowIndex):[...block.highlightRows,rowIndex].sort((left,right)=>left-right)});
  }
  return <div className={b.blockFields}>
    <AdminField label="Table caption (optional)"><input value={block.caption} maxLength={blockLimits.tableCaption} placeholder="What does this table show?" onChange={event=>onChange({...block,caption:event.target.value})}/></AdminField>
    <div className={b.tableToolbar}>
      <span className={b.hint}>{rows.length} rows × {columns.length} columns · max {blockLimits.tableRows} rows and {blockLimits.tableColumns} columns</span>
      <div className={b.inlineActions}>
        <AdminButton variant="secondary" icon={PlusIcon} disabled={columns.length>=blockLimits.tableColumns} onClick={addColumn}>Add column</AdminButton>
        <AdminButton variant="secondary" icon={PlusIcon} disabled={rows.length>=blockLimits.tableRows} onClick={addRow}>Add row</AdminButton>
      </div>
    </div>
    <div className={b.tableScroll} role="region" aria-label="Editable table" tabIndex={0}>
      <table className={b.tableAdmin}>
        <thead><tr>
          <th scope="col">Row</th>
          {columns.map((column,columnIndex)=><th scope="col" key={columnIndex}>
            <div className={b.tableHeadCell}>
              <input aria-label={`Column ${columnIndex+1} heading`} value={column} maxLength={blockLimits.tableCell} onChange={event=>setColumn(columnIndex,event.target.value)}/>
              <AdminButton variant="ghost" icon={TrashIcon} disabled={columns.length<=1} aria-label={`Remove column ${columnIndex+1}`} onClick={()=>removeColumn(columnIndex)}/>
            </div>
          </th>)}
        </tr></thead>
        <tbody>{rows.map((row,rowIndex)=><tr key={rowIndex} data-highlight={block.highlightRows.includes(rowIndex)}>
          <th scope="row"><div className={b.tableRowMeta}>
            <label className={b.tableHighlight}>
              <input type="checkbox" checked={block.highlightRows.includes(rowIndex)} aria-label={`Highlight row ${rowIndex+1}`} onChange={()=>toggleHighlight(rowIndex)}/>
              <span>Highlight</span>
            </label>
            <AdminButton variant="ghost" icon={TrashIcon} disabled={rows.length<=1} aria-label={`Remove row ${rowIndex+1}`} onClick={()=>removeRow(rowIndex)}/>
          </div></th>
          {row.map((cell,columnIndex)=><td key={columnIndex}><input aria-label={`Row ${rowIndex+1} column ${columnIndex+1}`} value={cell} maxLength={blockLimits.tableCell} onChange={event=>setCell(rowIndex,columnIndex,event.target.value)}/></td>)}
        </tr>)}</tbody>
      </table>
    </div>
    <p className={b.hint}>Highlighted rows are emphasised for readers. The rendered table gets a caption, scoped headers and a keyboard-scrollable wrapper.</p>
  </div>;
}
