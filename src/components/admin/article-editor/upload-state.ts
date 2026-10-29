"use client";
import {createContext} from "react";
export const ArticleUploadContext=createContext<(busy:boolean)=>void>(()=>{});
