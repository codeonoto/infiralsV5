"use client";

import { forwardRef, useLayoutEffect, useRef, type ComponentPropsWithoutRef } from "react";
import { Popover } from "radix-ui";
import { gsap } from "gsap";
import { setMenuFillOrigin } from "../radial-fill";

/** The shared public menu shell; Radix continues to own focus, Escape and dismissal. */
export const NavbarMenuSurface = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<typeof Popover.Content> & { navbarMotion?: boolean }>(function NavbarMenuSurface({ navbarMotion = true, ...props }, forwardedRef) {
  const local = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = local.current;
    if (!element || !navbarMotion || !document.querySelector("[data-public-navbar]")) return;
    element.dataset.publicNavbarMenu = "";
    delete element.dataset.navigationClosing;
    const closeForNavigation = () => { element.dataset.navigationClosing = "true"; };
    window.addEventListener("infirals:close-navbar-menus", closeForNavigation);
    const context = gsap.context(() => {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.fromTo(element, { autoAlpha: 0, y: -8, scale: .975 }, { autoAlpha: 1, y: 0, scale: 1, duration: .28, ease: "power3.out", clearProps: "transform,opacity,visibility" });
      const trigger = document.querySelector(`[data-public-navbar] [aria-controls="${CSS.escape(element.id)}"]`);
      if (trigger) gsap.fromTo(trigger, { scale: .94 }, { scale: 1, duration: .3, ease: "back.out(1.4)", clearProps: "transform" });
      const rows = element.querySelectorAll(":scope > .desktop-dropdown-link, :scope > .notification-menu-heading, :scope > .notification-menu-filters");
      gsap.fromTo(rows, { opacity: 0, y: -4 }, { opacity: 1, y: 0, stagger: .025, duration: .22, delay: .04, clearProps: "transform,opacity" });
    }, element);
    let exit: gsap.core.Tween | undefined;
    const observer = new MutationObserver(() => {
      if (element.dataset.state !== "closed" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      context.kill();
      exit = gsap.to(element, { autoAlpha: 0, y: -5, scale: .985, duration: .16, ease: "power2.in" });
    });
    observer.observe(element, { attributes: true, attributeFilter: ["data-state"] });
    return () => { window.removeEventListener("infirals:close-navbar-menus", closeForNavigation); observer.disconnect(); exit?.kill(); context.revert(); };
  }, [navbarMotion]);
  return <Popover.Content {...props} onClickCapture={event => {
    props.onClickCapture?.(event);
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!(event.target instanceof Element) || !event.target.closest("a[href]")) return;
    event.currentTarget.dataset.navigationClosing = "true";
    window.dispatchEvent(new Event("infirals:close-navbar-menus"));
  }} onPointerOver={event => { setMenuFillOrigin(event); props.onPointerOver?.(event); }} ref={element => {
    local.current = element;
    if (typeof forwardedRef === "function") forwardedRef(element);
    else if (forwardedRef) forwardedRef.current = element;
  }} />;
});
