"use client";

import { useState } from "react";
import { apiPatchJson } from "@/lib/api";

export function StatusMenu({ complaintId, initialStatus }: { complaintId: number, initialStatus: string }) {
    const [status, setStatus] = useState(initialStatus);
    const [isUpdating, setIsUpdating] = useState(false);

    const handleStatusChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newStatus = e.target.value;
        setStatus(newStatus);
        setIsUpdating(true);

        try {
            // This calls your central API wrapper, automatically attaching the correct token!
            await apiPatchJson(`/api/complaints/${complaintId}/status`, { status: newStatus });
            
        } catch (error) {
            console.error("Error updating status:", error);
            alert("Failed to update status. Check console for details.");
            setStatus(initialStatus); // Revert the dropdown if the server failed
        } finally {
            setIsUpdating(false);
        }
    };

    return (
        <div className="flex items-center space-x-3 bg-slate-900 p-2 rounded-lg border border-slate-800">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Case Status
            </label>
            <select
                value={status}
                onChange={handleStatusChange}
                disabled={isUpdating}
                className={`text-sm font-medium p-1.5 rounded bg-slate-800 border focus:ring-2 focus:outline-none transition-colors ${
                    status === "Open" ? "border-red-500/50 text-red-400" :
                    status === "Investigating" ? "border-amber-500/50 text-amber-400" :
                    status === "Resolved" ? "border-emerald-500/50 text-emerald-400" :
                    "border-slate-600 text-slate-400"
                }`}
            >
                <option value="Open">🔴 Open</option>
                <option value="Investigating">🟡 Investigating</option>
                <option value="Resolved">🟢 Resolved</option>
                <option value="Archived">⚪ Archived</option>
            </select>
            {isUpdating && <span className="text-xs text-slate-500 animate-pulse">Saving...</span>}
        </div>
    );
}