# LeverSwitch

Reusable client component: `src/components/ui/lever-switch.tsx`. Scoped styling: `src/components/ui/lever-switch.module.css`.

Used by the auth signup and post-signup onboarding consent fields. It retains a native checkbox, including label clicks, Space, required consent validation, disabled state and form events. It supports both `checked`/`onChange` and uncontrolled `defaultChecked` props. The `Component` export remains an alias for the supplied example import.

```tsx
import { LeverSwitch } from "@/components/ui/lever-switch";

<label>
  <LeverSwitch checked={accepted} onChange={event => setAccepted(event.target.checked)} required name="terms" />
  Accept the terms
</label>
```

For an icon-only use, provide `aria-label` on `LeverSwitch`.

Auth refinement, 17 October 2026: the control occupies 44×30px, with a 34px slot and 16px red ball. Its native checkbox retains a 44×44px target. Consent rows center the lever vertically beside the text.

## Supplied recording

Reviewed `Recording 2026-10-17 000901.mp4`: 7.73 seconds, 360×232, 30 fps. Representative frames and movement samples are saved in `output/qa/lever-reference-20261017/`.

The control has a round glossy red knob, silver stem and rounded horizontal slot. OFF leans left with a grey slot; ON moves right and leans right with a green slot. The handle translates and rotates together over 200 ms, using a quick ease-in/ease-out transition. It does not pulse or run a continuous animation. Reduced motion retains the two states with no transition. Forced colors uses the native checkbox.

The supplied prompt contained the structure without CSS. The appearance and motion are reconstructed from the recording; final rendered visual parity is pending because browser control is disabled in Work settings.
