/** Visual-only class strings for pill-style filter controls. Pass as `className` to the normal SearchInput / Select / Input. */

/** SearchInput: white pill, soft shadow, no outline or ring when focused. */
export const PILL_SEARCH = 'sm:w-96 [&_.pointer-events-none]:left-5 [&_input]:!h-12 [&_input]:!rounded-full [&_input]:!border-transparent [&_input]:!bg-white [&_input]:!pl-12 [&_input]:!text-sm [&_input]:!shadow-[0_6px_24px_-10px_rgba(15,23,42,0.18)] [&_input]:placeholder:text-slate-400 [&_input:focus]:!border-transparent [&_input:focus]:!outline-none [&_input:focus]:!ring-0 [&_input:focus]:!ring-offset-0'

/** Native Select: white pill, soft shadow, no border or ring when focused. */
export const PILL_SELECT = '!h-12 !rounded-full !border-transparent !bg-white !pl-5 !pr-10 !text-sm !font-medium !text-slate-700 !shadow-[0_6px_24px_-10px_rgba(15,23,42,0.18)] focus:!border-transparent focus:!outline-none focus:!ring-0'

/** Native date Input: same pill look. */
export const PILL_DATE = '!h-12 !rounded-full !border-transparent !bg-white !px-6 !text-sm !text-slate-700 !shadow-[0_6px_24px_-10px_rgba(15,23,42,0.18)] focus:!border-transparent focus:!outline-none focus:!ring-0'

/** Pill primary button (violet gradient). Pass as `className` to the normal Button. */
export const PILL_BUTTON = 'h-11 rounded-full bg-gradient-to-r from-violet-600 to-violet-500 px-6 font-semibold shadow-[0_10px_24px_-10px_rgba(124,58,237,0.65)] transition-all hover:-translate-y-0.5 hover:brightness-110 hover:shadow-[0_14px_28px_-10px_rgba(124,58,237,0.7)]'

/** Borderless, airy CardHeader. */
export const SOFT_HEADER = 'border-0 px-1 pb-5 pt-1 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:tracking-tight [&_p]:mt-1 [&_p]:text-[13px] [&_p]:leading-5 [&_p]:text-slate-400'

/** Rounded row-cards for the shared DataTable (wrap the table in a div with this). */
export const ROW_CARDS = [
  '[&_table]:w-full [&_table]:border-separate [&_table]:border-spacing-y-4 [&_table]:divide-y-0',
  '[&_thead]:bg-transparent [&_tbody]:divide-y-0 [&_tbody]:bg-transparent',
  '[&_th:first-child]:pl-8 [&_th:last-child]:pr-8 [&_th]:px-4 [&_th]:py-2 [&_th]:text-[10px] [&_th]:font-semibold [&_th]:tracking-[0.16em] [&_th]:text-slate-400',
  '[&_tbody_td]:bg-white [&_tbody_td]:outline [&_tbody_td]:outline-1 [&_tbody_td]:outline-white [&_tbody_td]:px-4 [&_tbody_td]:py-5 [&_tbody_td]:transition-colors',
  '[&_tbody_td:first-child]:rounded-l-[32px] [&_tbody_td:first-child]:pl-8 [&_tbody_td:last-child]:rounded-r-[32px] [&_tbody_td:last-child]:pr-8',
].join(' ')

/** Soft, rounded form content for dialogs: quiet fields and inner panels. */
export const SOFT_MODAL = [
  '[&_.field]:rounded-xl [&_.field]:border-slate-200 [&_.field]:bg-slate-50/70 [&_.field]:shadow-none [&_.field:focus]:bg-white',
  '[&_input.field]:h-11 [&_select.field]:h-11',
  '[&_label]:text-[13px] [&_label]:font-medium [&_label]:text-slate-700',
  '[&>div.rounded-xl]:!rounded-2xl [&>div.rounded-xl]:!border-slate-100 [&>div.rounded-xl]:bg-slate-50/60 [&>div.rounded-xl]:p-5',
  '[&>fieldset]:!rounded-2xl [&>fieldset]:!border-slate-100 [&>fieldset]:bg-slate-50/60 [&>fieldset]:p-5 [&>fieldset>legend]:text-[13px]',
].join(' ')

/** Pill footer buttons for dialogs. */
export const PILL_SECONDARY = '!h-11 !rounded-full !border-slate-200 !px-6'

/** Visual-only skin for the form: soft rounded section cards, quiet headings, rounder fields, pill action bar. */
export const FORM_SKIN = [
  'space-y-6',
  '[&>div.grid]:!grid-cols-1 [&>div.grid>div:last-child]:!col-span-1 [&>div.grid]:gap-6 [&>div.grid]:!rounded-[28px] [&>div.grid]:!border-slate-100 [&>div.grid]:p-7 [&>div.grid]:shadow-[0_1px_2px_rgba(15,23,42,0.03),0_16px_40px_-24px_rgba(15,23,42,0.2)] md:[&>div.grid]:p-8',
  '[&>div.grid_h2]:text-[15px] [&>div.grid_h2]:tracking-tight [&>div.grid>div:first-child>p]:mt-1.5 [&>div.grid>div:first-child>p]:text-[13px] [&>div.grid>div:first-child>p]:leading-5 [&>div.grid>div:first-child>p]:text-slate-400',
  '[&_.field]:rounded-xl [&_.field]:border-slate-200 [&_.field]:bg-slate-50/70 [&_.field]:shadow-none [&_.field:focus]:bg-white',
  '[&_input.field]:h-11 [&_select.field]:h-11',
  '[&_div:has(>button[role=switch])]:!items-center [&_div:has(>button[role=switch])]:rounded-2xl [&_div:has(>button[role=switch])]:bg-slate-50/70 [&_div:has(>button[role=switch])]:px-5 [&_div:has(>button[role=switch])]:py-4 [&_div:has(>button[role=switch])_label]:text-[13.5px] [&_div:has(>button[role=switch])_label]:font-semibold [&_div:has(>button[role=switch])_label]:text-slate-800 [&_div:has(>button[role=switch])_p]:mt-0.5 [&_div:has(>button[role=switch])_p]:text-xs [&_div:has(>button[role=switch])_p]:text-slate-400',
  '[&_[role=group]]:gap-2 [&_[role=group]>button]:!h-9 [&_[role=group]>button]:!rounded-full [&_[role=group]>button]:!px-4 [&_[role=group]>button[aria-pressed=false]]:!border-slate-200 [&_[role=group]>button[aria-pressed=false]]:!bg-slate-50/70 [&_[role=group]>button[aria-pressed=false]]:!text-slate-600 [&_[role=group]>button[aria-pressed=false]:hover]:!bg-white [&_[role=group]>button[aria-pressed=true]]:shadow-[0_6px_16px_-8px_rgba(124,58,237,0.6)]',
  '[&>div.sticky]:border-0 [&>div.sticky]:!bg-transparent [&>div.sticky]:shadow-none [&>div.sticky]:backdrop-blur-none [&>div.sticky_button]:!h-11 [&>div.sticky_button]:!rounded-full [&>div.sticky_button]:!px-6',
].join(' ')

/** Settings page: pill tabs (scrollbar hidden) plus soft section cards, fields, switch rows and action bar inside the panels. Classes only. */
export const SETTINGS_SKIN = [
  '[&>[role=tablist]]:w-fit [&>[role=tablist]]:max-w-full [&>[role=tablist]]:gap-1 [&>[role=tablist]]:rounded-full [&>[role=tablist]]:border-0 [&>[role=tablist]]:bg-slate-100/80 [&>[role=tablist]]:p-1 [&>[role=tablist]]:[scrollbar-width:none] [&>[role=tablist]::-webkit-scrollbar]:hidden',
  '[&_[role=tab]]:mb-0 [&_[role=tab]]:shrink-0 [&_[role=tab]]:rounded-full [&_[role=tab]]:border-0 [&_[role=tab]]:px-5 [&_[role=tab]]:py-2 [&_[role=tab]]:text-[13px] [&_[role=tab]]:font-semibold [&_[role=tab]]:transition-all [&_[role=tab][data-state=active]]:bg-white [&_[role=tab][data-state=active]]:text-violet-700 [&_[role=tab][data-state=active]]:shadow-[0_2px_8px_-2px_rgba(15,23,42,0.18)]',
  '[&>[role=tabpanel]]:pt-6',
  '[&_div.grid.gap-6.p-5]:!grid-cols-1 [&_div.grid.gap-6.p-5>div:last-child]:!col-span-1 [&_div.grid.gap-6.p-5]:gap-6 [&_div.grid.gap-6.p-5]:!rounded-[28px] [&_div.grid.gap-6.p-5]:!border-slate-100 [&_div.grid.gap-6.p-5]:!p-7 [&_div.grid.gap-6.p-5]:shadow-[0_1px_2px_rgba(15,23,42,0.03),0_16px_40px_-24px_rgba(15,23,42,0.2)]',
  '[&_div.grid.gap-6.p-5_h2]:text-[15px] [&_div.grid.gap-6.p-5_h2]:tracking-tight [&_div.grid.gap-6.p-5>div:first-child>p]:mt-1.5 [&_div.grid.gap-6.p-5>div:first-child>p]:text-[13px] [&_div.grid.gap-6.p-5>div:first-child>p]:leading-5 [&_div.grid.gap-6.p-5>div:first-child>p]:text-slate-400',
  '[&_.field]:rounded-xl [&_.field]:border-slate-200 [&_.field]:bg-slate-50/70 [&_.field]:shadow-none [&_.field:focus]:bg-white [&_input.field]:h-11 [&_select.field]:h-11',
  '[&_div:has(>button[role=switch])]:!items-center [&_div:has(>button[role=switch])]:rounded-2xl [&_div:has(>button[role=switch])]:bg-slate-50/70 [&_div:has(>button[role=switch])]:px-5 [&_div:has(>button[role=switch])]:py-4',
  '[&_div.sticky]:border-0 [&_div.sticky]:!bg-transparent [&_div.sticky]:shadow-none [&_div.sticky]:backdrop-blur-none [&_div.sticky_button]:!h-11 [&_div.sticky_button]:!rounded-full [&_div.sticky_button]:!px-6',
].join(' ')

/** Settings > Payments: soft rounded cards, quiet headers, softer provider tiles and pill buttons. Classes only. */
export const PAYMENTS_SKIN = [
  '[&_div.shadow-sm.rounded-xl]:!rounded-[28px] [&_div.shadow-sm.rounded-xl]:!border-slate-100 [&_div.shadow-sm.rounded-xl]:shadow-[0_1px_2px_rgba(15,23,42,0.03),0_16px_40px_-24px_rgba(15,23,42,0.2)]',
  '[&_div.shadow-sm.rounded-xl>div:first-child]:border-0 [&_div.shadow-sm.rounded-xl>div:first-child]:px-7 [&_div.shadow-sm.rounded-xl>div:first-child]:pb-1 [&_div.shadow-sm.rounded-xl>div:first-child]:pt-7',
  '[&_div.shadow-sm.rounded-xl_h2]:text-[15px] [&_div.shadow-sm.rounded-xl_h2]:tracking-tight [&_div.shadow-sm.rounded-xl_h2+p]:mt-1 [&_div.shadow-sm.rounded-xl_h2+p]:text-[13px] [&_div.shadow-sm.rounded-xl_h2+p]:text-slate-400',
  '[&_div.shadow-sm.rounded-xl>div:nth-child(2)]:px-7 [&_div.shadow-sm.rounded-xl>div:nth-child(2)]:pb-7 [&_div.shadow-sm.rounded-xl>div:nth-child(2)]:pt-5',
  '[&_label.rounded-xl]:!rounded-2xl [&_label.rounded-xl]:!border-slate-200 [&_label.rounded-xl]:!bg-slate-50/70 [&_label.rounded-xl]:!p-5 [&_label.rounded-xl:has(input:checked)]:!border-violet-300 [&_label.rounded-xl:has(input:checked)]:!bg-violet-50/70 [&_label.rounded-xl:has(input:checked)]:!ring-0 [&_label.rounded-xl:has(input:checked)]:shadow-[0_10px_26px_-14px_rgba(124,58,237,0.55)]',
  '[&_.field]:rounded-xl [&_.field]:border-slate-200 [&_.field]:bg-slate-50/70 [&_.field]:shadow-none [&_.field:focus]:bg-white [&_input.field]:h-11',
  '[&_div.justify-end>button]:!h-11 [&_div.justify-end>button]:!rounded-full [&_div.justify-end>button]:!px-6',
  '[&_button[aria-expanded]]:!rounded-3xl [&_button[aria-expanded]]:!border-slate-100 [&_button[aria-expanded]]:!px-7 [&_button[aria-expanded]]:!py-5 [&_button[aria-expanded]]:shadow-[0_1px_2px_rgba(15,23,42,0.03),0_16px_40px_-24px_rgba(15,23,42,0.2)]',
  '[&_div.border-violet-200]:!rounded-2xl [&_div.border-violet-200]:!border-0',
].join(' ')

/** Settings > CRM: soft rounded cards, quiet headers, rounder fields/tiles and pill buttons. Classes only. */
export const CRM_SKIN = [
  '[&_div.shadow-sm.rounded-xl:not(.p-4)]:!rounded-[28px] [&_div.shadow-sm.rounded-xl:not(.p-4)]:!border-slate-100 [&_div.shadow-sm.rounded-xl:not(.p-4)]:shadow-[0_1px_2px_rgba(15,23,42,0.03),0_16px_40px_-24px_rgba(15,23,42,0.2)]',
  '[&_div.shadow-sm.rounded-xl:not(.p-4)>div:first-child]:border-0 [&_div.shadow-sm.rounded-xl:not(.p-4)>div:first-child]:px-7 [&_div.shadow-sm.rounded-xl:not(.p-4)>div:first-child]:pb-1 [&_div.shadow-sm.rounded-xl:not(.p-4)>div:first-child]:pt-7',
  '[&_div.shadow-sm.rounded-xl:not(.p-4) h2]:text-[15px] [&_div.shadow-sm.rounded-xl:not(.p-4) h2]:tracking-tight [&_div.shadow-sm.rounded-xl:not(.p-4) h2+p]:mt-1 [&_div.shadow-sm.rounded-xl:not(.p-4) h2+p]:text-[13px] [&_div.shadow-sm.rounded-xl:not(.p-4) h2+p]:text-slate-400',
  '[&_div.shadow-sm.rounded-xl:not(.p-4)>div:nth-child(2)]:px-7 [&_div.shadow-sm.rounded-xl:not(.p-4)>div:nth-child(2)]:pb-7 [&_div.shadow-sm.rounded-xl:not(.p-4)>div:nth-child(2)]:pt-5',
  '[&_div.shadow-sm.rounded-xl.p-4]:!rounded-2xl [&_div.shadow-sm.rounded-xl.p-4]:!border-slate-100 [&_div.shadow-sm.rounded-xl.p-4]:!bg-slate-50/70 [&_div.shadow-sm.rounded-xl.p-4]:!shadow-none',
  '[&_.field]:rounded-xl [&_.field]:border-slate-200 [&_.field]:bg-slate-50/70 [&_.field]:shadow-none [&_.field:focus]:bg-white [&_input.field]:h-11',
  '[&_button:not([role=switch])]:!rounded-full [&_div.flex-wrap>button:not([role=switch])]:!h-11 [&_div.flex-wrap>button:not([role=switch])]:!px-6',
  '[&_ul.rounded-lg]:!rounded-2xl [&_p.bg-amber-50]:!rounded-2xl [&_p.bg-amber-50]:!px-4 [&_p.bg-amber-50]:!py-3',
].join(' ')

/** Settings > Notifications: the CRM card look plus quiet section dividers and a light table header. Classes only. */
export const NOTIFY_SKIN = [
  CRM_SKIN,
  '[&_section.border-t]:!border-0 [&_section.border-t]:!pt-2 [&_section]:rounded-2xl',
  '[&_thead]:bg-transparent [&_th]:text-[10px] [&_th]:font-semibold [&_th]:tracking-[0.14em] [&_th]:text-slate-400 [&_td]:py-4',
  '[&_h2.text-base]:text-lg [&_h2.text-base]:tracking-tight',
].join(' ')

/** Settings > WhatsApp automations: the notifications look, with each automation as its own soft tile. Classes only. */
export const AUTOMATION_SKIN = [
  NOTIFY_SKIN,
  '[&_ul.divide-y]:grid [&_ul.divide-y]:gap-4 [&_ul.divide-y]:divide-y-0 xl:[&_ul.divide-y]:grid-cols-2 [&_ul.divide-y>li]:!flex-col [&_ul.divide-y>li]:!flex-nowrap [&_ul.divide-y>li]:justify-between [&_ul.divide-y>li]:rounded-3xl [&_ul.divide-y>li]:bg-white [&_ul.divide-y>li]:p-6 [&_ul.divide-y>li]:shadow-[0_1px_2px_rgba(15,23,42,0.04),0_14px_34px_-22px_rgba(15,23,42,0.25)] [&_ul.divide-y>li]:ring-1 [&_ul.divide-y>li]:ring-slate-100 [&_ul.divide-y>li]:transition-all [&_ul.divide-y>li:hover]:-translate-y-0.5 [&_ul.divide-y>li>div:last-child]:justify-end [&_ul.divide-y>li>div:last-child]:border-t [&_ul.divide-y>li>div:last-child]:border-slate-100 [&_ul.divide-y>li>div:last-child]:pt-4',
  '[&_li_div:has(>button[role=switch])]:!bg-slate-50 [&_li_div:has(>button[role=switch])]:!py-2',
  '[&_li_button:not([role=switch])]:!bg-slate-50',
].join(' ')
