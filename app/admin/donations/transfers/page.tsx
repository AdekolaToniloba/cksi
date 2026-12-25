"use client";

import { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { RefreshCcw } from "lucide-react";
import { DonationsTabs } from "@/components/admin/admin-ui";

type Notice = {
  id: string;
  amount: string;
  currency: string;
  transferDate: string;
  senderName: string;
  email: string;
  status: "UNVERIFIED" | "MATCHED" | "REJECTED";
  reviewNote: string | null;
  createdAt: string;
};

type ConfirmForm = {
  notificationId: string | null;
  amount: string;
  receivedAt: string;
  bankTransactionRef: string;
  donorName: string;
  donorEmail: string;
  receiptRequested: boolean;
  note: string;
};

const EMPTY_FORM: ConfirmForm = {
  notificationId: null,
  amount: "",
  receivedAt: new Date().toISOString().slice(0, 10),
  bankTransactionRef: "",
  donorName: "",
  donorEmail: "",
  receiptRequested: false,
  note: "",
};

function naira(amount: string) {
  return `₦${Number(amount).toLocaleString("en-NG", { minimumFractionDigits: 2 })}`;
}

export default function TransferReconciliationPage() {
  const [status, setStatus] = useState<Notice["status"]>("UNVERIFIED");
  const [notices, setNotices] = useState<Notice[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [form, setForm] = useState<ConfirmForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/admin/donations/transfers?status=${status}`);
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not load notices");
      setNotices(result.data);
    } catch (error) {
      setMessage({ kind: "error", text: error instanceof Error ? error.message : "Could not load notices" });
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  const startMatch = (notice: Notice) => {
    setMessage(null);
    setForm({
      ...EMPTY_FORM,
      notificationId: notice.id,
      amount: notice.amount,
      receivedAt: notice.transferDate,
      donorName: notice.senderName,
      donorEmail: notice.email,
    });
  };

  const confirm = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/donations/transfers/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: form.amount,
          currency: "NGN",
          receivedAt: form.receivedAt,
          bankTransactionRef: form.bankTransactionRef,
          notificationId: form.notificationId ?? undefined,
          donorName: form.donorName || undefined,
          donorEmail: form.donorEmail || undefined,
          receiptRequested: form.receiptRequested,
          note: form.note || undefined,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not record the transfer");
      setMessage({ kind: "ok", text: `Recorded ${naira(result.data.amount)} as a confirmed donation.` });
      setForm(EMPTY_FORM);
      load();
    } catch (error) {
      setMessage({ kind: "error", text: error instanceof Error ? error.message : "Could not record the transfer" });
    } finally {
      setSaving(false);
    }
  };

  const reject = async (notice: Notice) => {
    const note = window.prompt("Why is this notice being rejected? (for example: not on the statement)");
    if (!note) return;
    const response = await fetch(`/api/admin/donations/transfers/${notice.id}/reject`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ note }),
    });
    const result = await response.json();
    setMessage(response.ok ? { kind: "ok", text: "Notice rejected." } : { kind: "error", text: result.error });
    load();
  };

  return (
    <div className="space-y-6">
      <DonationsTabs active="transfers" />
      <div>
        <h1 className="text-2xl font-bold">Bank transfer reconciliation</h1>
        <p className="text-sm text-muted-foreground">
          Record transfers only from CKSI&apos;s UBA bank statement. A donor&apos;s notice is a claim, not proof of
          payment. Each bank transaction reference can be recorded once.
        </p>
      </div>

      {message && (
        <Alert variant={message.kind === "error" ? "destructive" : "default"} role="status">
          <AlertDescription>{message.text}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{form.notificationId ? "Confirm matched transfer" : "Record a transfer from the statement"}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={confirm} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="ref">Bank transaction reference</Label>
              <Input id="ref" required value={form.bankTransactionRef}
                onChange={(event) => setForm({ ...form, bankTransactionRef: event.target.value })} />
            </div>
            <div>
              <Label htmlFor="amount">Amount received (₦)</Label>
              <Input id="amount" required inputMode="decimal" value={form.amount}
                onChange={(event) => setForm({ ...form, amount: event.target.value.replace(/[^\d.]/g, "") })} />
            </div>
            <div>
              <Label htmlFor="received">Date on statement</Label>
              <Input id="received" type="date" required value={form.receivedAt}
                onChange={(event) => setForm({ ...form, receivedAt: event.target.value })} />
            </div>
            <div>
              <Label htmlFor="donor-name">Donor name (optional)</Label>
              <Input id="donor-name" value={form.donorName}
                onChange={(event) => setForm({ ...form, donorName: event.target.value })} />
            </div>
            <div>
              <Label htmlFor="donor-email">Donor email (optional)</Label>
              <Input id="donor-email" type="email" value={form.donorEmail}
                onChange={(event) => setForm({ ...form, donorEmail: event.target.value })} />
            </div>
            <div className="flex items-center gap-2 pt-6">
              <input id="receipt" type="checkbox" checked={form.receiptRequested}
                onChange={(event) => setForm({ ...form, receiptRequested: event.target.checked })} />
              <Label htmlFor="receipt">Queue an email receipt</Label>
            </div>
            <div className="md:col-span-2">
              <Label htmlFor="note">Reconciliation note (optional, no account numbers)</Label>
              <Textarea id="note" maxLength={500} value={form.note}
                onChange={(event) => setForm({ ...form, note: event.target.value })} />
            </div>
            <div className="md:col-span-2 flex gap-2">
              <Button type="submit" disabled={saving}>{saving ? "Recording..." : "Record confirmed transfer"}</Button>
              {form.notificationId && (
                <Button type="button" variant="outline" onClick={() => setForm(EMPTY_FORM)}>Cancel match</Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Donor transfer notices</CardTitle>
          <div className="flex gap-2">
            {(["UNVERIFIED", "MATCHED", "REJECTED"] as const).map((option) => (
              <Button key={option} size="sm" variant={status === option ? "default" : "outline"} onClick={() => setStatus(option)}>
                {option.toLowerCase()}
              </Button>
            ))}
            <Button size="sm" variant="ghost" onClick={load} aria-label="Refresh">
              <RefreshCcw className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading...</p>
          ) : notices.length === 0 ? (
            <p className="text-sm text-muted-foreground">No {status.toLowerCase()} notices.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Transfer date</TableHead>
                  <TableHead>Sender</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {notices.map((notice) => (
                  <TableRow key={notice.id}>
                    <TableCell>{notice.transferDate}</TableCell>
                    <TableCell>{notice.senderName}</TableCell>
                    <TableCell>{notice.email}</TableCell>
                    <TableCell className="text-right">{naira(notice.amount)}</TableCell>
                    <TableCell>
                      <Badge variant={notice.status === "REJECTED" ? "destructive" : "secondary"}>{notice.status.toLowerCase()}</Badge>
                    </TableCell>
                    <TableCell className="text-right space-x-2">
                      {notice.status === "UNVERIFIED" && (
                        <>
                          <Button size="sm" onClick={() => startMatch(notice)}>Match</Button>
                          <Button size="sm" variant="outline" onClick={() => reject(notice)}>Reject</Button>
                        </>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
