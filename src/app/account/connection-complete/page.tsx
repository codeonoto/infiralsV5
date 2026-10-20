"use client";
import {useEffect} from "react";
import Link from "next/link";
import pageDesign from "@/components/ui/page-design.module.css";
export default function ConnectionComplete() {
  useEffect(()=>{window.close();},[]);
  return <main id="main" className={pageDesign.page}><section className={pageDesign.section}><h1>Return to your profile</h1><p>Authorization has finished. Return to the original profile tab to review and save your connection. You can close this tab.</p><Link href="/account/profile/edit?section=public-profile&panel=connections">Return to Connections</Link></section></main>;
}
