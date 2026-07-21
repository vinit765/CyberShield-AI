import Link from "next/link";

import { RiskBadge } from "@/components/risk-badge";
import { Table, TableCell, TableHead, TableRow } from "@/components/ui/table";
import { formatCurrency, formatDate } from "@/utils/format";
import type { Complaint } from "@/utils/types";

export function ComplaintTable({ complaints }: { complaints: Complaint[] }) {
  return (
    <div className="overflow-x-auto">
      <Table>
        <thead>
          <tr>
            <TableHead>Investigation</TableHead>
            <TableHead>Citizen</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Risk</TableHead>
            <TableHead>Officer</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Created</TableHead>
          </tr>
        </thead>
        <tbody>
          {complaints.map((complaint) => (
            <TableRow key={complaint.id}>
              <TableCell>
                <Link href={`/investigation?case=${complaint.id}`} className="font-semibold text-accent-foreground">
                  {complaint.investigation_id}
                </Link>
              </TableCell>
              <TableCell>{complaint.citizen_name}</TableCell>
              <TableCell>{complaint.scam_category}</TableCell>
              <TableCell>{formatCurrency(complaint.fraud_amount)}</TableCell>
              <TableCell>
                <RiskBadge level={complaint.risk_level} />
              </TableCell>
              <TableCell>{complaint.assigned_officer}</TableCell>
              <TableCell>{complaint.status}</TableCell>
              <TableCell>{formatDate(complaint.created_at)}</TableCell>
            </TableRow>
          ))}
        </tbody>
      </Table>
    </div>
  );
}

