"use client";

import {useContext,useId,useState,type ReactNode} from "react";
import {Checkbox,Dialog,Popover,RadioGroup,Select,Switch,Tooltip} from "radix-ui";
import {DayPicker} from "react-day-picker";
import {CalendarBlankIcon,CaretDownIcon,CaretLeftIcon,CaretRightIcon,CheckIcon,ClockIcon,MinusIcon,XIcon} from "@phosphor-icons/react";
import {adminSans,adminMono} from "./admin-fonts";
import {AdminAppearanceContext} from "./use-admin-appearance";
import s from "./admin-controls.module.css";

const portalFonts=`${adminSans.variable} ${adminMono.variable}`;
export type AdminOption={value:string;label:string;disabled?:boolean};

export function AdminCalendar({value,onChange,disabled=false,autoFocus=false}:{value?:Date;onChange:(value:Date|undefined)=>void;disabled?:boolean;autoFocus?:boolean}){
  return <DayPicker mode="single" selected={value} onSelect={onChange} defaultMonth={value} disabled={disabled} showOutsideDays fixedWeeks autoFocus={autoFocus} classNames={{root:s.calendar,months:s.months,month:s.month,month_caption:s.caption,caption_label:s.captionLabel,nav:s.calendarNav,button_previous:s.calendarArrow,button_next:s.calendarArrow,month_grid:s.monthGrid,weekdays:s.weekdays,weekday:s.weekday,week:s.week,day:s.day,day_button:s.dayButton,selected:s.selected,today:s.today,outside:s.outside,disabled:s.disabled,hidden:s.hidden}} components={{Chevron:({orientation})=>orientation==="left"?<CaretLeftIcon size={16} aria-hidden="true"/>:orientation==="down"?<CaretDownIcon size={16} aria-hidden="true"/>:<CaretRightIcon size={16} aria-hidden="true"/>}}/>;
}

export function AdminDatePicker({label,value,onChange,disabled=false}:{label:string;value?:Date;onChange:(value:Date|undefined)=>void;disabled?:boolean}){
  const appearance=useContext(AdminAppearanceContext);
  const [open,setOpen]=useState(false);
  const text=value?new Intl.DateTimeFormat("en-GB",{day:"2-digit",month:"short",year:"numeric"}).format(value):"Choose a date";
  return <div className={s.field}><span>{label}</span><Popover.Root open={open} onOpenChange={setOpen}><Popover.Trigger className={s.trigger} disabled={disabled} aria-label={`${label}: ${text}`}><CalendarBlankIcon size={17} aria-hidden="true"/><span>{text}</span><CaretDownIcon size={14} aria-hidden="true"/></Popover.Trigger><Popover.Portal><Popover.Content className={`${portalFonts} ${s.popover}`} style={{...appearance.style,colorScheme:appearance.mode}} data-mode={appearance.mode} align="start" sideOffset={8} collisionPadding={12} aria-label={label}><AdminCalendar value={value} onChange={date=>{onChange(date);setOpen(false);}} autoFocus/></Popover.Content></Popover.Portal></Popover.Root></div>;
}

export function AdminSelect({label,value,onChange,options,placeholder="Choose an option",disabled=false,hideLabel=false}:{label:string;value?:string;onChange:(value:string)=>void;options:AdminOption[];placeholder?:string;disabled?:boolean;hideLabel?:boolean}){
  const appearance=useContext(AdminAppearanceContext);
  return <div className={s.field}><span className={hideLabel?s.visuallyHidden:undefined}>{label}</span><Select.Root value={value} onValueChange={onChange} disabled={disabled}><Select.Trigger className={s.trigger} aria-label={label}><Select.Value placeholder={placeholder}/><Select.Icon><CaretDownIcon size={14} aria-hidden="true"/></Select.Icon></Select.Trigger><Select.Portal><Select.Content className={`${portalFonts} ${s.selectMenu}`} style={{...appearance.style,colorScheme:appearance.mode}} data-mode={appearance.mode} position="popper" sideOffset={6} collisionPadding={12}><Select.Viewport className={s.selectViewport}>{options.map(option=><Select.Item key={option.value} value={option.value} disabled={option.disabled} className={s.selectItem}><Select.ItemText>{option.label}</Select.ItemText><Select.ItemIndicator><CheckIcon size={15} weight="bold" aria-hidden="true"/></Select.ItemIndicator></Select.Item>)}</Select.Viewport></Select.Content></Select.Portal></Select.Root></div>;
}

const hours=Array.from({length:24},(_,i)=>({value:String(i).padStart(2,"0"),label:String(i).padStart(2,"0")}));
const minutes=Array.from({length:12},(_,i)=>({value:String(i*5).padStart(2,"0"),label:String(i*5).padStart(2,"0")}));
export function AdminTimePicker({label,value,onChange,disabled=false,minuteStep=5}:{label:string;value:string;onChange:(value:string)=>void;disabled?:boolean;minuteStep?:1|5|15}){
  const appearance=useContext(AdminAppearanceContext);
  const choices=minuteStep===5?minutes:Array.from({length:60/minuteStep},(_,i)=>({value:String(i*minuteStep).padStart(2,"0"),label:String(i*minuteStep).padStart(2,"0")}));
  const [hour,minute]=value.split(":"),minuteOptions=choices.some(option=>option.value===minute)?choices:[...choices,{value:minute,label:minute}].sort((a,b)=>a.value.localeCompare(b.value));
  return <div className={s.field}><span>{label}</span><Popover.Root><Popover.Trigger className={s.trigger} disabled={disabled} aria-label={`${label}: ${value}`}><ClockIcon size={17} aria-hidden="true"/><span>{value}</span><CaretDownIcon size={14} aria-hidden="true"/></Popover.Trigger><Popover.Portal><Popover.Content className={`${portalFonts} ${s.popover}`} style={{...appearance.style,colorScheme:appearance.mode}} data-mode={appearance.mode} align="start" sideOffset={8} collisionPadding={12} aria-label={label}><div className={s.timeHeader}><ClockIcon size={18} aria-hidden="true"/><strong>Choose time</strong><span>24-hour</span></div><div className={s.timeFields}><AdminSelect label="Hour" value={hour} options={hours} onChange={next=>onChange(`${next}:${minute}`)}/><span>:</span><AdminSelect label="Minute" value={minute} options={minuteOptions} onChange={next=>onChange(`${hour}:${next}`)}/></div><Popover.Close className={s.done}>Done</Popover.Close></Popover.Content></Popover.Portal></Popover.Root></div>;
}

export function AdminCheckbox({label,checked,onChange,disabled=false}:{label:string;checked:boolean|"indeterminate";onChange:(value:boolean|"indeterminate")=>void;disabled?:boolean}){
  const id=useId();
  return <label className={s.checkLabel} htmlFor={id} data-disabled={disabled||undefined}><Checkbox.Root id={id} className={s.checkbox} checked={checked} onCheckedChange={onChange} disabled={disabled}><Checkbox.Indicator>{checked==="indeterminate"?<MinusIcon size={13} weight="bold" aria-hidden="true"/>:<CheckIcon size={13} weight="bold" aria-hidden="true"/>}</Checkbox.Indicator></Checkbox.Root><span>{label}</span></label>;
}

export function AdminSwitch({label,checked,onChange,disabled=false}:{label:string;checked:boolean;onChange:(value:boolean)=>void;disabled?:boolean}){
  const id=useId();
  return <label className={s.checkLabel} htmlFor={id} data-disabled={disabled||undefined}><Switch.Root id={id} className={s.switch} checked={checked} onCheckedChange={onChange} disabled={disabled}><Switch.Thumb className={s.switchThumb}/></Switch.Root><span>{label}</span></label>;
}

export function AdminRadioGroup({label,value,onChange,options}:{label:string;value:string;onChange:(value:string)=>void;options:AdminOption[]}){
  const id=useId();
  return <div className={s.field}><span id={id}>{label}</span><RadioGroup.Root className={s.radios} aria-labelledby={id} value={value} onValueChange={onChange}>{options.map((option,index)=><label key={option.value} className={s.checkLabel} htmlFor={`${id}-${index}`} data-disabled={option.disabled||undefined}><RadioGroup.Item id={`${id}-${index}`} className={s.radio} value={option.value} disabled={option.disabled}><RadioGroup.Indicator className={s.radioDot}/></RadioGroup.Item>{option.label}</label>)}</RadioGroup.Root></div>;
}

export function AdminPopup({trigger,title,description,children,footer}:{trigger:ReactNode;title:string;description:string;children:ReactNode;footer?:ReactNode}){
  const appearance=useContext(AdminAppearanceContext);
  return <Dialog.Root><Dialog.Trigger asChild>{trigger}</Dialog.Trigger><Dialog.Portal><Dialog.Overlay className={s.overlay}/><Dialog.Content className={`${portalFonts} ${s.dialog}`} style={{...appearance.style,colorScheme:appearance.mode}} data-mode={appearance.mode}><Dialog.Title className={s.dialogTitle}>{title}</Dialog.Title><Dialog.Description className={s.dialogDescription}>{description}</Dialog.Description><Dialog.Close className={s.close} aria-label="Close popup"><XIcon size={18} aria-hidden="true"/></Dialog.Close><div className={s.dialogBody}>{children}</div>{footer&&<div className={s.dialogFooter}>{footer}</div>}</Dialog.Content></Dialog.Portal></Dialog.Root>;
}

export function AdminTooltip({children,text}:{children:ReactNode;text:string}){
  const appearance=useContext(AdminAppearanceContext);
  return <Tooltip.Provider delayDuration={250}><Tooltip.Root><Tooltip.Trigger asChild>{children}</Tooltip.Trigger><Tooltip.Portal><Tooltip.Content className={`${portalFonts} ${s.tooltip}`} style={{...appearance.style,colorScheme:appearance.mode}} data-mode={appearance.mode} sideOffset={8} collisionPadding={12}>{text}<Tooltip.Arrow className={s.tooltipArrow}/></Tooltip.Content></Tooltip.Portal></Tooltip.Root></Tooltip.Provider>;
}
