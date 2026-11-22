import React from "react";
import {
  Calendar,
  Check,
  CheckSquare,
  Clock,
  FileText,
  Mail,
  Table,
  X,
} from "lucide-react";
import { FaInstagram } from "react-icons/fa";
import { darkPanel, whiteBtn } from "./constants";

const APPROVAL_META = {
  calender: {
    title: "Calendar Approval Required",
    subtitle: "Review the event before creating it.",
    approveLabel: "Approve & Create",
    badgeBg: "border-violet-500/25 bg-violet-500/10",
    Icon: Calendar,
    iconColor: "text-violet-400",
  },
  instagram: {
    title: "Instagram Publish Approval",
    subtitle: "Review the image and caption before publishing.",
    approveLabel: "Approve & Publish",
    badgeBg: "border-pink-500/25 bg-pink-500/10",
    Icon: FaInstagram,
    iconColor: "text-pink-400",
  },
  google_doc: {
    title: "Google Doc Approval Required",
    subtitle: "Review the document title and content before creating it.",
    approveLabel: "Approve & Create",
    badgeBg: "border-blue-500/25 bg-blue-500/10",
    Icon: FileText,
    iconColor: "text-blue-400",
  },
  spreadsheet: {
    title: "Google Spreadsheet Approval Required",
    subtitle:
      "Review the spreadsheet title and initial rows before creating it.",
    approveLabel: "Approve & Create",
    badgeBg: "border-emerald-500/25 bg-emerald-500/10",
    Icon: Table,
    iconColor: "text-emerald-400",
  },
  task: {
    title: "Google Task Approval Required",
    subtitle: "Review the task details before adding it to Google Tasks.",
    approveLabel: "Approve & Create",
    badgeBg: "border-cyan-500/25 bg-cyan-500/10",
    Icon: CheckSquare,
    iconColor: "text-cyan-400",
  },
  email: {
    title: "Email Approval Required",
    subtitle: "Review the email before sending.",
    approveLabel: "Approve & Send",
    badgeBg: "border-amber-500/25 bg-amber-500/10",
    Icon: Mail,
    iconColor: "text-amber-400",
  },
};

function ApprovalCard({ pendingApproval, approvalLoading, onApprove }) {
  if (!pendingApproval) return null;

  const meta = APPROVAL_META[pendingApproval.type] || APPROVAL_META.email;
  const { Icon } = meta;

  const renderDetails = () => {
    if (pendingApproval.type === "email") {
      return (
        <div className="space-y-3 rounded-xl border border-white/[0.08] bg-black/50 p-4">
          <div>
            <p className="mb-1 text-[11px] uppercase tracking-wider text-white/40">
              Recipient
            </p>
            <p className="break-all text-sm text-white">
              {pendingApproval?.email?.to || "Not provided"}
            </p>
          </div>
          <div>
            <p className="mb-1 text-[11px] uppercase tracking-wider text-white/40">
              Subject
            </p>
            <p className="text-sm font-medium text-white">
              {pendingApproval?.email?.subject || "Not provided"}
            </p>
          </div>
          <div>
            <p className="mb-1 text-[11px] uppercase tracking-wider text-white/40">
              Body
            </p>
            <p className="max-h-48 overflow-y-auto whitespace-pre-wrap break-words text-sm text-white/80">
              {pendingApproval?.email?.body || "Not provided"}
            </p>
          </div>
        </div>
      );
    }

    if (pendingApproval.type === "calender") {
      return (
        <div className="space-y-3 rounded-xl border border-white/[0.08] bg-black/50 p-4">
          <div>
            <p className="mb-1 text-[11px] uppercase tracking-wider text-white/40">
              Title
            </p>
            <p className="break-words text-sm font-medium text-white">
              {pendingApproval?.event?.summary || "Not provided"}
            </p>
          </div>
          <div>
            <p className="mb-1 text-[11px] uppercase tracking-wider text-white/40">
              Description
            </p>
            <p className="text-sm text-white/80">
              {pendingApproval?.event?.description || "Not provided"}
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <p className="mb-1 text-[11px] uppercase tracking-wider text-white/40">
                Start
              </p>
              <p className="flex items-center gap-2 text-sm text-white/90">
                <Calendar size={14} className="text-violet-400" />
                {pendingApproval?.event?.startDateTime
                  ? new Date(
                      pendingApproval.event.startDateTime
                    ).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                      timeZone: pendingApproval.event.timeZone,
                    })
                  : "Not provided"}
              </p>
            </div>
            <div>
              <p className="mb-1 text-[11px] uppercase tracking-wider text-white/40">
                End
              </p>
              <p className="flex items-center gap-2 text-sm text-white/90">
                <Clock size={14} className="text-violet-400" />
                {pendingApproval?.event?.endDateTime
                  ? new Date(pendingApproval.event.endDateTime).toLocaleString(
                      "en-IN",
                      {
                        dateStyle: "medium",
                        timeStyle: "short",
                        timeZone: pendingApproval.event.timeZone,
                      }
                    )
                  : "Not provided"}
              </p>
            </div>
          </div>
          <p className="text-xs text-white/40">
            Timezone: {pendingApproval?.event?.timeZone}
          </p>
        </div>
      );
    }

    if (pendingApproval.type === "google_doc") {
      return (
        <div className="space-y-3 rounded-xl border border-white/[0.08] bg-black/50 p-4">
          <div>
            <p className="mb-1 text-[11px] uppercase tracking-wider text-white/40">
              Document Title
            </p>
            <p className="break-words text-sm font-medium text-white">
              {pendingApproval?.doc?.title || "Untitled Document"}
            </p>
          </div>
          <div>
            <p className="mb-1 text-[11px] uppercase tracking-wider text-white/40">
              Content Preview
            </p>
            <p className="max-h-48 overflow-y-auto whitespace-pre-wrap break-words text-sm text-white/80">
              {pendingApproval?.doc?.content || "No content provided"}
            </p>
          </div>
        </div>
      );
    }

    if (pendingApproval.type === "spreadsheet") {
      const rows = pendingApproval?.spreadsheet?.rows || [];
      return (
        <div className="space-y-3 rounded-xl border border-white/[0.08] bg-black/50 p-4">
          <div className="flex flex-wrap gap-6">
            <div>
              <p className="mb-1 text-[11px] uppercase tracking-wider text-white/40">
                Spreadsheet Title
              </p>
              <p className="text-sm font-medium text-white">
                {pendingApproval?.spreadsheet?.title || "Untitled Spreadsheet"}
              </p>
            </div>
            <div>
              <p className="mb-1 text-[11px] uppercase tracking-wider text-white/40">
                First Tab
              </p>
              <p className="text-sm text-white/80">
                {pendingApproval?.spreadsheet?.sheetTitle || "Sheet1"}
              </p>
            </div>
          </div>

          {rows.length > 0 && (
            <div>
              <p className="mb-1.5 text-[11px] uppercase tracking-wider text-white/40">
                Initial Rows ({rows.length})
              </p>
              <div className="max-h-40 overflow-auto rounded-lg border border-white/10 bg-black/60 p-2.5 font-mono text-xs text-white/80">
                {rows.map((row, idx) => (
                  <div
                    key={idx}
                    className={`truncate py-1 ${
                      idx === 0
                        ? "border-b border-white/10 font-semibold text-cyan-300"
                        : ""
                    }`}
                  >
                    {Array.isArray(row) ? row.join("  |  ") : String(row)}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      );
    }

    if (pendingApproval.type === "task") {
      return (
        <div className="space-y-3 rounded-xl border border-white/[0.08] bg-black/50 p-4">
          <div>
            <p className="mb-1 text-[11px] uppercase tracking-wider text-white/40">
              Task Title
            </p>
            <p className="break-words text-sm font-medium text-white">
              {pendingApproval?.task?.title || "Untitled Task"}
            </p>
          </div>
          {pendingApproval?.task?.notes && (
            <div>
              <p className="mb-1 text-[11px] uppercase tracking-wider text-white/40">
                Notes
              </p>
              <p className="whitespace-pre-wrap break-words text-sm text-white/80">
                {pendingApproval.task.notes}
              </p>
            </div>
          )}
          {pendingApproval?.task?.due && (
            <div>
              <p className="mb-1 text-[11px] uppercase tracking-wider text-white/40">
                Due Date
              </p>
              <p className="flex items-center gap-2 text-sm text-white/90">
                <Clock size={14} className="text-cyan-400" />
                {new Date(pendingApproval.task.due).toLocaleString("en-IN", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </p>
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="space-y-3 rounded-xl border border-white/[0.08] bg-black/50 p-4">
        {pendingApproval.imageUrl && (
          <img
            src={pendingApproval.imageUrl}
            alt="Instagram post preview"
            className="max-h-72 w-full rounded-lg border border-white/10 object-contain"
          />
        )}
        <div>
          <p className="mb-1 text-[11px] uppercase tracking-wider text-white/40">
            Caption
          </p>
          <p className="whitespace-pre-wrap break-words text-sm text-white/85">
            {pendingApproval.caption || "No caption provided"}
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className={`rounded-2xl border-indigo-500/30 p-5 ${darkPanel}`}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`flex size-10 items-center justify-center rounded-xl border ${meta.badgeBg}`}
          >
            <Icon className={`size-5 ${meta.iconColor}`} />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">{meta.title}</h3>
            <p className="text-xs text-white/50">{meta.subtitle}</p>
          </div>
        </div>

        <span className="hidden rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-indigo-300 sm:inline-block">
          Approval Required
        </span>
      </div>

      {renderDetails()}

      <div className="mt-4 flex justify-end gap-2.5">
        <button
          type="button"
          disabled={approvalLoading}
          onClick={() => onApprove(false)}
          className="inline-flex h-9 cursor-pointer items-center rounded-xl border border-red-500/25 bg-red-500/[0.06] px-4 text-xs font-medium text-red-400 transition hover:bg-red-500/15 hover:text-red-300 disabled:opacity-50"
        >
          <X className="mr-1.5 size-3.5" />
          {approvalLoading ? "Processing..." : "Reject"}
        </button>
        <button
          type="button"
          disabled={approvalLoading}
          onClick={() => onApprove(true)}
          className={`inline-flex h-9 items-center px-4 text-xs disabled:opacity-50 ${whiteBtn}`}
        >
          <Check className="mr-1.5 size-3.5" />
          {approvalLoading ? "Processing..." : meta.approveLabel}
        </button>
      </div>
    </div>
  );
}

export default ApprovalCard;