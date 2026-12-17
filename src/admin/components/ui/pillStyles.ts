/** Visual-only class strings for pill-style filter controls. Pass as `className` to the normal SearchInput / Select / Input. */

/** SearchInput: white pill, soft shadow, no outline or ring when focused. */
export const PILL_SEARCH = 'sm:w-96 [&_.pointer-events-none]:left-5 [&_input]:!h-12 [&_input]:!rounded-full [&_input]:!border-transparent [&_input]:!bg-white [&_input]:!pl-12 [&_input]:!text-sm [&_input]:!shadow-[0_6px_24px_-10px_rgba(15,23,42,0.18)] [&_input]:placeholder:text-slate-400 [&_input:focus]:!border-transparent [&_input:focus]:!outline-none [&_input:focus]:!ring-0 [&_input:focus]:!ring-offset-0'

/** Native Select: white pill, soft shadow, no border or ring when focused. */
export const PILL_SELECT = '!h-12 !rounded-full !border-transparent !bg-white !pl-6 !pr-12 !text-sm !font-medium !text-slate-700 !shadow-[0_6px_24px_-10px_rgba(15,23,42,0.18)] focus:!border-transparent focus:!outline-none focus:!ring-0'

/** Native date Input: same pill look. */
export const PILL_DATE = '!h-12 !rounded-full !border-transparent !bg-white !px-6 !text-sm !text-slate-700 !shadow-[0_6px_24px_-10px_rgba(15,23,42,0.18)] focus:!border-transparent focus:!outline-none focus:!ring-0'
