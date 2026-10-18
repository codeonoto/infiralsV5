# Profile control sources

The owner requested these controls on 13 October 2026. INFIRALS colours, glass surfaces, typography, focus rings and reduced-motion support are local adaptations.

- Checkbox HTML/CSS: [kyle1dev / afraid-wasp-94](https://uiverse.io/kyle1dev/afraid-wasp-94). Copyright 2026 kyle1dev (Kyle). The scale/bounce, drawn check stroke and rounded outline are adapted in `profile-form-controls`.
- Switch HTML/CSS: [TimTrayler / quiet-swan-35](https://uiverse.io/TimTrayler/quiet-swan-35). Copyright 2026 TimTrayler (Tim Trayler). The rounded rail, moving knob and original .2s/.4s timing are adapted in `profile-form-controls`.
- Dropdown: [Özer / interior.dev](https://21st.dev/@ddoemonn/components/dropdown), MIT license shown on the component page. Source viewed using the owner's Sblock account's available free copy. The original CELL, NUDGE, SLIDE and OPEN spring parameters, opening scale/offset and moving highlight are adapted. Radix Select provides portalling, collision handling, keyboard navigation and typeahead instead of the original custom hook.
- Calendar: [Cnippet / Calendar5](https://21st.dev/@cnippet-dev/components/v-calendar-5). Source viewed with the owner's available free copy. The custom `DropdownProps` adapter and single-date/month-year picker pattern are adapted in `profile-birthdate`. The original page imports external utility components; INFIRALS uses its themed dropdown and installed `react-day-picker` 9 rather than copying unknown utility implementations. Birthdays end today and begin at 1900.
- React DayPicker: copyright 2014–2025 Giampaolo Bellavite and contributors, MIT. Installed dependency carries its upstream license.

## MIT notice for adapted MIT components

Copyright 2026 kyle1dev (Kyle).
Copyright 2026 TimTrayler (Tim Trayler).
Copyright Özer / interior.dev, as identified on the source component page.

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
