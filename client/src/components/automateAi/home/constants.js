import {
  Calendar,
  CheckSquare,
  FileSpreadsheet,
  FileText,
  FolderSearch,
  Globe,
  ImagePlus,
  Mail,
  Table,
} from "lucide-react";
import { FaInstagram } from "react-icons/fa";

export const darkPanel =
  "border border-white/10 bg-white/[0.03] backdrop-blur-xl shadow-[0_24px_60px_rgba(0,0,0,0.65)]";

export const whiteBtn =
  "rounded-xl bg-white text-black font-semibold hover:bg-white/90 transition cursor-pointer";

export const menuSeparator = "my-1.5 h-px bg-white/[0.08]";

export const TOOL_META = {
  web_search: { label: "Web Search", icon: Globe, color: "text-sky-400" },
  analyze_image: { label: "Vision", icon: ImagePlus, color: "text-purple-400" },
  send_email: { label: "Send Email", icon: Mail, color: "text-amber-400" },
  list_emails: { label: "Gmail", icon: Mail, color: "text-amber-300" },
  create_calender_event: {
    label: "Create Event",
    icon: Calendar,
    color: "text-violet-400",
  },
  list_calender_events: {
    label: "Calendar",
    icon: Calendar,
    color: "text-violet-300",
  },
  publish_instagram_post: {
    label: "Instagram",
    icon: FaInstagram,
    color: "text-pink-400",
  },
  create_google_doc: {
    label: "Create Doc",
    icon: FileText,
    color: "text-blue-400",
  },
  read_google_doc: {
    label: "Read Doc",
    icon: FileText,
    color: "text-blue-300",
  },
  create_spreadsheet: {
    label: "Create Sheet",
    icon: FileSpreadsheet,
    color: "text-emerald-400",
  },
  append_sheet_row: {
    label: "Write Sheet",
    icon: Table,
    color: "text-emerald-300",
  },
  read_sheet: {
    label: "Read Sheet",
    icon: Table,
    color: "text-teal-300",
  },
  search_drive_files: {
    label: "Google Drive",
    icon: FolderSearch,
    color: "text-yellow-400",
  },
  create_task: {
    label: "Create Task",
    icon: CheckSquare,
    color: "text-cyan-400",
  },
  list_tasks: {
    label: "Google Tasks",
    icon: CheckSquare,
    color: "text-cyan-300",
  },
};

export const QUICK_PROMPTS = [
  {
    title: "Summarize unread emails",
    prompt: "Check my unread emails and summarize the most important ones.",
    badge: "Gmail",
  },
  {
    title: "Create a Google Sheet tracker",
    prompt:
      'Create a new Google Spreadsheet titled "Project Tracker" with headers ["Task", "Owner", "Status", "Due Date"].',
    badge: "Sheets",
  },
  {
    title: "Draft a Google Doc",
    prompt:
      'Create a Google Doc titled "Weekly Status Update" with sections for Completed, In Progress, and Next Steps.',
    badge: "Docs",
  },
  {
    title: "Check schedule & tasks",
    prompt: "List my upcoming calendar events and pending Google Tasks.",
    badge: "Calendar & Tasks",
  },
];