"use client";
import { useEffect,useRef } from "react";
import { notify } from "@/components/ui/site-toaster";

export function useStudioFeedback(message:string,errors:string[]){
  const previous=useRef({message:"",error:""});

  useEffect(()=>{
    if(message&&message!==previous.current.message){
      if(/loaded|restored/i.test(message))notify.info(message,{id:"studio-feedback"});else notify.success(message,{id:"studio-feedback"});
    }
    previous.current.message=message;
  },[message]);
  useEffect(()=>{const error=errors.slice(0,2).join(" ");if(error)notify.error(error,{id:"studio-error"});},[errors]);
}
