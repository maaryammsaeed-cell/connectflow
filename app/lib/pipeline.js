// Pipeline board ke shared helpers — client aur server dono jagah use hote hain,
// is liye yahan koi mongoose / DB import nahi hai.

import { INBOX_STAGES } from "./inbox";

export const PIPELINE_STAGES = INBOX_STAGES;
export const CLOSED_STAGES = ["Won", "Lost"];

export const PIPELINE_STAGE_META = {
  "New Lead": {
    label: "New Leads",
    dot: "bg-sky-500",
    header: "bg-sky-50",
    accent: "border-sky-400",
    pill: "bg-sky-500",
    hint: "Fresh inquiries waiting for first contact",
  },
  Contacted: {
    label: "Contacted",
    dot: "bg-violet-500",
    header: "bg-violet-50",
    accent: "border-violet-400",
    pill: "bg-violet-500",
    hint: "Reached out, waiting for a response",
  },
  Interested: {
    label: "Interested",
    dot: "bg-amber-500",
    header: "bg-amber-50",
    accent: "border-amber-400",
    pill: "bg-amber-500",
    hint: "Showed interest in your offer",
  },
  "Appointment Set": {
    label: "Appointment Set",
    dot: "bg-teal-500",
    header: "bg-teal-50",
    accent: "border-teal-400",
    pill: "bg-teal-500",
    hint: "Meeting or appointment booked",
  },
  "Follow-up": {
    label: "Follow-up",
    dot: "bg-rose-500",
    header: "bg-rose-50",
    accent: "border-rose-400",
    pill: "bg-rose-500",
    hint: "Needs another follow-up touchpoint",
  },
  Won: {
    label: "Closed (Won)",
    dot: "bg-emerald-500",
    header: "bg-emerald-50",
    accent: "border-emerald-400",
    pill: "bg-emerald-500",
    hint: "Converted into a customer",
  },
  Lost: {
    label: "Closed (Lost)",
    dot: "bg-slate-400",
    header: "bg-slate-100",
    accent: "border-slate-400",
    pill: "bg-slate-400",
    hint: "Closed without a sale",
  },
};

export function stageLabel(stage) {
  return PIPELINE_STAGE_META[stage]?.label || stage;
}

export function isClosedStage(stage) {
  return CLOSED_STAGES.includes(stage);
}
