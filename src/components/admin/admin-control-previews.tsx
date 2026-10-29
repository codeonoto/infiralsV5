"use client";

import {useState} from "react";
import {CalendarBlankIcon,InfoIcon,SlidersHorizontalIcon} from "@phosphor-icons/react";
import {AdminCalendar,AdminCheckbox,AdminDatePicker,AdminPopup,AdminRadioGroup,AdminSelect,AdminSwitch,AdminTimePicker,AdminTooltip} from "./admin-controls";
import {AdminBadge,AdminButton,AdminPanel} from "./admin-ui";
import s from "./admin-components.module.css";

export function AdminControlPreviews({initialDate}:{initialDate:string}){
  const [date,setDate]=useState<Date|undefined>(()=>new Date(initialDate));
  const [time,setTime]=useState(()=>new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Kolkata",hour:"2-digit",minute:"2-digit",hour12:false}).format(new Date(initialDate)));
  const [section,setSection]=useState("overview"),[checked,setChecked]=useState<boolean|"indeterminate">(true),[mixed,setMixed]=useState<boolean|"indeterminate">("indeterminate"),[notifications,setNotifications]=useState(false),[density,setDensity]=useState("comfortable");
  const dateText=date?new Intl.DateTimeFormat("en-GB",{day:"2-digit",month:"short",year:"numeric"}).format(date):"No date selected";
  return <div id="admin-interactions" className={s.anchor}>
    <div className={s.grid}>
      <AdminPanel title="Calendar & time" icon={CalendarBlankIcon} detail={<AdminBadge>Local preview</AdminBadge>}>
        <div className={s.calendarPreview}><AdminCalendar value={date} onChange={setDate}/><div className={s.fields}><AdminDatePicker label="Preview date" value={date} onChange={setDate}/><AdminTimePicker label="Preview time" value={time} onChange={setTime}/><output className={s.selectionOutput}>{dateText} · {time}</output></div></div>
        <div className={s.spec}><code>AdminCalendar · AdminDatePicker · AdminTimePicker</code><span>Keyboard navigation, compact date popovers and 24-hour time selection. Article publication uses one-minute precision.</span></div>
      </AdminPanel>
      <AdminPanel title="Dropdowns & selection" icon={SlidersHorizontalIcon} detail={<AdminBadge>Local preview</AdminBadge>}>
        <div className={s.fields}><AdminSelect label="Preview section" value={section} onChange={setSection} options={[{value:"overview",label:"Overview"},{value:"server",label:"Server monitoring"},{value:"analytics",label:"Web analytics"},{value:"article",label:"Article Room · planned",disabled:true}]}/><div className={s.selectionGrid}><AdminCheckbox label="Include charts" checked={checked} onChange={setChecked}/><AdminCheckbox label="Select all sections" checked={mixed} onChange={setMixed}/><AdminCheckbox label="Unavailable option" checked={false} onChange={()=>{}} disabled/><AdminSwitch label="Preview notifications" checked={notifications} onChange={setNotifications}/></div><AdminRadioGroup label="Preview density" value={density} onChange={setDensity} options={[{value:"comfortable",label:"Comfortable"},{value:"compact",label:"Compact"}]}/></div>
        <div className={s.spec}><code>AdminSelect · AdminCheckbox · AdminSwitch · AdminRadioGroup</code><span>Selected ticks, mixed and disabled states, and keyboard controls.</span></div>
      </AdminPanel>
    </div>
    <AdminPanel title="Popups & tooltips" className={s.popupPanel} detail={<AdminBadge>Local preview</AdminBadge>}>
      <div className={s.previewRow}><AdminPopup trigger={<AdminButton variant="secondary">Open popup</AdminButton>} title="Preview configuration" description="Review the controls selected in this catalog. Changes stay in this preview."><dl className={s.previewDetails}><div><dt>Date</dt><dd>{dateText}</dd></div><div><dt>Time</dt><dd>{time}</dd></div><div><dt>Section</dt><dd>{section==="overview"?"Overview":section==="server"?"Server monitoring":"Web analytics"}</dd></div><div><dt>Density</dt><dd>{density}</dd></div><div><dt>Charts</dt><dd>{checked===true?"Included":"Not included"}</dd></div></dl></AdminPopup><AdminTooltip text="These shared controls can be reused on future admin pages."><AdminButton variant="ghost" icon={InfoIcon}>About these controls</AdminButton></AdminTooltip></div>
      <div className={s.spec}><code>AdminPopup · AdminTooltip</code><span>Focus returns to the trigger after closing. Escape and outside click dismiss the popup.</span></div>
    </AdminPanel>
  </div>;
}
