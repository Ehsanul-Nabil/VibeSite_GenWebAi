import {
  CheckSquare,
  FileSpreadsheet,
  FileText,
  FolderSearch,
  Mail,
} from "lucide-react";
import { FaInstagram } from "react-icons/fa";
import { SlCalender } from "react-icons/sl";

export const integrationList = [
  {
    id: "gmail",
    name: "Gmail",
    description:
      "Send, search, and summarize emails directly through your AI agent with approval controls.",
    icon: Mail,
    iconColor: "text-amber-400",
    iconBg: "border-amber-500/25 bg-amber-500/10",
    provider: "google",
    providerLabel: "Google OAuth",
    scopes: ["Read Inbox", "Send Email"],
  },
  {
    id: "google_calender",
    name: "Google Calendar",
    description:
      "View upcoming schedules and create new calendar events using your AI agent.",
    icon: SlCalender,
    iconColor: "text-violet-400",
    iconBg: "border-violet-500/25 bg-violet-500/10",
    provider: "google",
    providerLabel: "Google OAuth",
    scopes: ["List Events", "Create Event"],
  },
  {
    id: "google_docs",
    name: "Google Docs",
    description:
      "Generate reports, meeting notes, and proposals or read existing Google Docs.",
    icon: FileText,
    iconColor: "text-blue-400",
    iconBg: "border-blue-500/25 bg-blue-500/10",
    provider: "google",
    providerLabel: "Google OAuth",
    scopes: ["Create Doc", "Read Doc"],
  },
  {
    id: "google_sheets",
    name: "Google Sheets",
    description:
      "Create spreadsheets, log new rows, and read structured data from Google Sheets.",
    icon: FileSpreadsheet,
    iconColor: "text-emerald-400",
    iconBg: "border-emerald-500/25 bg-emerald-500/10",
    provider: "google",
    providerLabel: "Google OAuth",
    scopes: ["Create Sheet", "Append Rows", "Read Sheet"],
  },
  {
    id: "google_drive",
    name: "Google Drive",
    description:
      "Search, list, and retrieve shareable links to files and folders in Google Drive.",
    icon: FolderSearch,
    iconColor: "text-yellow-400",
    iconBg: "border-yellow-500/25 bg-yellow-500/10",
    provider: "google",
    providerLabel: "Google OAuth",
    scopes: ["Search Files", "File Links"],
  },
  {
    id: "google_tasks",
    name: "Google Tasks",
    description:
      "Create to-do items with due dates and track pending tasks in Google Tasks.",
    icon: CheckSquare,
    iconColor: "text-cyan-400",
    iconBg: "border-cyan-500/25 bg-cyan-500/10",
    provider: "google",
    providerLabel: "Google OAuth",
    scopes: ["Create Task", "List Tasks"],
  },
  {
    id: "instagram",
    name: "Instagram",
    description:
      "Publish images to your Instagram Business account with AI-generated captions and hashtags.",
    icon: FaInstagram,
    iconColor: "text-pink-400",
    iconBg: "border-pink-500/25 bg-pink-500/10",
    provider: "instagram",
    providerLabel: "Meta Graph API",
    scopes: ["Publish Media", "Captions"],
  },
];