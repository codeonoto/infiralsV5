"use client";

// Adapted from BoardUI's free MIT Table primitive (mertcanesmergul/boardui).
// Uses the project's own palette and CSS instead of BoardUI global styles.
import type {Ref} from "react";
import s from "./board-table.module.css";
import {Cell,Column,Row,Table as AriaTable,TableBody,TableHeader,type TableProps as AriaTableProps} from "react-aria-components";

export interface TableProps extends Omit<AriaTableProps,"className">{
  className?:string;
  containerClassName?:string;
  ref?:Ref<HTMLTableElement>;
}
export function BoardTable({className,containerClassName,ref,...props}:TableProps){
  return <div className={`${s.tableScroll} ${containerClassName??""}`}><AriaTable ref={ref} {...props} className={`${s.table} ${className??""}`}/></div>;
}
export {TableHeader,Column as TableColumn,TableBody,Row as TableRow,Cell as TableCell};
