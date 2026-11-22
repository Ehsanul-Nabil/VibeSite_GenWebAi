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

export const TOOL_CATEGORIES = [
  {
    id: "workspace",
    title: "Google Workspace",
    description: "Docs, Spreadsheets, Drive files, and Tasks",
  },
  {
    id: "comms",
    title: "Communication & Schedule",
    description: "Gmail inbox management and Google Calendar",
  },
  {
    id: "social_ai",
    title: "Social, Vision & Web",
    description: "Instagram publishing, image analysis, and web search",
  },
];

export const availableTools = [
  {
    id: "web_search",
    name: "Web Search",
    category: "social_ai",
    requiresApproval: false,
    icon: Globe,
    iconColor: "text-sky-400",
    description:
      "Search the web for real-time information, news, tutorials, documentation, and answers to your questions.",
  },
  {
    id: "analyze_image",
    name: "Image Analyzer",
    category: "social_ai",
    requiresApproval: false,
    icon: ImagePlus,
    iconColor: "text-purple-400",
    description:
      "Analyze images to identify objects, understand visual content, and answer questions about images.",
  },
  {
    id: "publish_instagram_post",
    name: "Instagram Publisher",
    category: "social_ai",
    requiresApproval: true,
    icon: FaInstagram,
    iconColor: "text-pink-400",
    description:
      "Publish images to your connected Instagram account with AI-generated or custom captions and hashtags.",
  },
  {
    id: "send_email",
    name: "Send Email",
    category: "comms",
    requiresApproval: true,
    icon: Mail,
    iconColor: "text-amber-400",
    description:
      "Compose and send emails directly through your connected Gmail account.",
  },
  {
    id: "list_emails",
    name: "Email Manager",
    category: "comms",
    requiresApproval: false,
    icon: Mail,
    iconColor: "text-amber-300",
    description:
      "Search and retrieve emails from your Gmail inbox, including unread messages and emails from specific senders.",
  },
  {
    id: "create_calender_event",
    name: "Create Calendar Event",
    category: "comms",
    requiresApproval: true,
    icon: Calendar,
    iconColor: "text-violet-400",
    description:
      "Create and schedule events in your Google Calendar with titles, descriptions, dates, and times.",
  },
  {
    id: "list_calender_events",
    name: "Calendar Manager",
    category: "comms",
    requiresApproval: false,
    icon: Calendar,
    iconColor: "text-violet-300",
    description:
      "View and retrieve your Google Calendar events, meetings, and upcoming schedules.",
  },
  {
    id: "create_google_doc",
    name: "Create Google Doc",
    category: "workspace",
    requiresApproval: true,
    icon: FileText,
    iconColor: "text-blue-400",
    description:
      "Generate reports, meeting notes, or proposals in Google Docs and get a shareable link.",
  },
  {
    id: "read_google_doc",
    name: "Read Google Doc",
    category: "workspace",
    requiresApproval: false,
    icon: FileText,
    iconColor: "text-blue-300",
    description: "Read and summarize content from existing Google Docs.",
  },
  {
    id: "create_spreadsheet",
    name: "Create Google Spreadsheet",
    category: "workspace",
    requiresApproval: true,
    icon: FileSpreadsheet,
    iconColor: "text-emerald-400",
    description:
      "Create a new Google Spreadsheet with a title, custom tab name, and optional initial rows.",
  },
  {
    id: "append_sheet_row",
    name: "Google Sheets Writer",
    category: "workspace",
    requiresApproval: false,
    icon: Table,
    iconColor: "text-emerald-300",
    description:
      "Log leads, expenses, or extracted data as new rows in Google Sheets.",
  },
  {
    id: "read_sheet",
    name: "Google Sheets Reader",
    category: "workspace",
    requiresApproval: false,
    icon: Table,
    iconColor: "text-teal-300",
    description: "Read and analyze rows from your Google Spreadsheets.",
  },
  {
    id: "search_drive_files",
    name: "Google Drive Search",
    category: "workspace",
    requiresApproval: false,
    icon: FolderSearch,
    iconColor: "text-yellow-400",
    description:
      "Search, list, and retrieve links to files and folders in Google Drive.",
  },
  {
    id: "create_task",
    name: "Create Google Task",
    category: "workspace",
    requiresApproval: true,
    icon: CheckSquare,
    iconColor: "text-cyan-400",
    description:
      "Turn emails or chat instructions into to-do items with due dates in Google Tasks.",
  },
  {
    id: "list_tasks",
    name: "Google Tasks Manager",
    category: "workspace",
    requiresApproval: false,
    icon: CheckSquare,
    iconColor: "text-cyan-300",
    description: "View and track your pending to-do items in Google Tasks.",
  },
];