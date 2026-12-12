"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, RefreshCw, ShieldCheck, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { api, ApiError } from "@/lib/api/v1";
import { useI18n } from "@/lib/i18n/context";
import { Skeleton } from "@/components/ui/skeleton";

type Role = "OWNER" | "ADMIN" | "MANAGER" | "STAFF";

type TeamMember = {
    id: string;
    email: string;
    name: string | null;
    role: Role;
    canDeferred: boolean;
    isActive: boolean;
};

const TEXT = {
    ar: {
        title: "المستخدمون",
        subtitle: "من يدخل على المتجر، وبأي صلاحية. الموظف يبيع ويستلم، والمدير يدير المالية، وأنت صاحب المتجر.",
        retry: "حاول مرة أخرى",
        error: "تعذّر تحميل المستخدمين",
        add: "إضافة مستخدم",
        name: "الاسم",
        email: "البريد الإلكتروني",
        password: "كلمة المرور",
        role: "الصلاحية",
        status: "الحالة",
        save: "إضافة",
        saving: "جارٍ الإضافة...",
        cancel: "إلغاء",
        active: "يعمل",
        inactive: "موقوف",
        activate: "تشغيل",
        deactivate: "إيقاف",
        you: "أنت",
        empty: "لا يوجد مستخدمون غيرك بعد.",
        password_hint: "٨ أحرف على الأقل. المستخدم يغيّرها بعد أول دخول.",
        roles: { OWNER: "صاحب المتجر", ADMIN: "مدير عام", MANAGER: "مدير", STAFF: "موظف" } as Record<Role, string>,
        cannot_change_owner: "صلاحية صاحب المتجر لا تُغيَّر من هنا.",
        short_password: "كلمة المرور قصيرة.",
        missing_email: "اكتب البريد الإلكتروني.",
    },
    en: {
        title: "Users",
        subtitle: "Who can get into the shop, and with what. Staff sell and receive, managers run the money, you own it.",
        retry: "Try again",
        error: "Could not load the users",
        add: "Add a user",
        name: "Name",
        email: "Email",
        password: "Password",
        role: "Role",
        status: "Status",
        save: "Add",
        saving: "Adding...",
        cancel: "Cancel",
        active: "Active",
        inactive: "Stopped",
        activate: "Turn on",
        deactivate: "Turn off",
        you: "You",
        empty: "No one else has access yet.",
        password_hint: "At least 8 characters. They can change it after the first sign-in.",
        roles: { OWNER: "Owner", ADMIN: "Admin", MANAGER: "Manager", STAFF: "Staff" } as Record<Role, string>,
        cannot_change_owner: "The owner's role cannot be changed here.",
        short_password: "That password is too short.",
        missing_email: "An email is needed.",
    },
};

export default function UsersPage() {
    const { locale } = useI18n();
    const text = TEXT[locale === "ar" ? "ar" : "en"];

    const [members, setMembers] = useState<TeamMember[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [formOpen, setFormOpen] = useState(false);
    const [form, setForm] = useState({ name: "", email: "", password: "", role: "STAFF" as Role });
    const [saving, setSaving] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [busyId, setBusyId] = useState<string | null>(null);

    const load = useCallback(async () => {
        setError(null);
        try {
            setMembers(await api<TeamMember[]>("/users"));
        } catch (e) {
            setError(e instanceof Error ? e.message : text.error);
        }
    }, [text.error]);

    useEffect(() => {
        load();
    }, [load]);

    async function addMember(event: React.FormEvent) {
        event.preventDefault();
        setFormError(null);
        if (!form.email.includes("@")) {
            setFormError(text.missing_email);
            return;
        }
        if (form.password.length < 8) {
            setFormError(text.short_password);
            return;
        }
        setSaving(true);
        try {
            const created = await api<TeamMember>("/users", {
                method: "POST",
                body: JSON.stringify({
                    email: form.email.trim(),
                    password: form.password,
                    name: form.name.trim() || undefined,
                    role: form.role,
                }),
            });
            setMembers((current) => [
                ...(current ?? []),
                { ...created, isActive: true, canDeferred: created.canDeferred ?? false },
            ]);
            setForm({ name: "", email: "", password: "", role: "STAFF" });
            setFormOpen(false);
        } catch (e) {
            setFormError(e instanceof ApiError ? e.message : text.error);
        } finally {
            setSaving(false);
        }
    }

    async function patchMember(member: TeamMember, patch: { role?: Role; isActive?: boolean }) {
        setBusyId(member.id);
        setError(null);
        try {
            const updated = await api<TeamMember>(`/users/${member.id}`, {
                method: "PATCH",
                body: JSON.stringify(patch),
            });
            setMembers((current) =>
                (current ?? []).map((row) => (row.id === member.id ? { ...row, ...updated } : row))
            );
        } catch (e) {
            setError(e instanceof ApiError ? e.message : text.error);
        } finally {
            setBusyId(null);
        }
    }

    return (
        <div className="space-y-8 animate-in fade-in duration-700 text-start pb-20 max-w-5xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                <div>
                    <h1 className="text-4xl md:text-5xl font-black tracking-tight text-foreground italic">{text.title}</h1>
                    <p className="text-muted-foreground mt-2 text-lg font-medium max-w-2xl">{text.subtitle}</p>
                </div>
                <Button onClick={() => setFormOpen((open) => !open)} className="gap-2 rounded-xl font-bold">
                    <Plus className="h-4 w-4" />
                    {text.add}
                </Button>
            </div>

            {error && (
                <Card className="border-none shadow-xl bg-destructive/5 rounded-[2rem]">
                    <CardContent className="flex flex-wrap items-center justify-between gap-4 p-8">
                        <span className="font-bold text-destructive">{error}</span>
                        <Button variant="outline" className="rounded-xl font-black text-xs" onClick={load}>
                            {text.retry}
                        </Button>
                    </CardContent>
                </Card>
            )}

            {formOpen && (
                <Card className="border-none shadow-xl bg-card/60 rounded-[2rem]">
                    <CardHeader>
                        <CardTitle className="text-lg font-black">{text.add}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={addMember} className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-2">
                                    <Label htmlFor="user-name">{text.name}</Label>
                                    <Input
                                        id="user-name"
                                        value={form.name}
                                        onChange={(event) => setForm({ ...form, name: event.target.value })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="user-email">{text.email}</Label>
                                    <Input
                                        id="user-email"
                                        type="email"
                                        dir="ltr"
                                        value={form.email}
                                        onChange={(event) => setForm({ ...form, email: event.target.value })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="user-password">{text.password}</Label>
                                    <Input
                                        id="user-password"
                                        type="password"
                                        dir="ltr"
                                        value={form.password}
                                        onChange={(event) => setForm({ ...form, password: event.target.value })}
                                    />
                                    <p className="text-xs text-muted-foreground">{text.password_hint}</p>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="user-role">{text.role}</Label>
                                    <select
                                        id="user-role"
                                        value={form.role}
                                        onChange={(event) => setForm({ ...form, role: event.target.value as Role })}
                                        className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                                    >
                                        <option value="STAFF">{text.roles.STAFF}</option>
                                        <option value="MANAGER">{text.roles.MANAGER}</option>
                                        <option value="ADMIN">{text.roles.ADMIN}</option>
                                    </select>
                                </div>
                            </div>
                            {formError && <p className="text-sm text-destructive font-bold">{formError}</p>}
                            <div className="flex gap-3">
                                <Button type="submit" disabled={saving}>
                                    {saving ? text.saving : text.save}
                                </Button>
                                <Button type="button" variant="ghost" onClick={() => setFormOpen(false)}>
                                    {text.cancel}
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            )}

            {!members ? (
                <Skeleton className="h-64 w-full rounded-[2rem]" />
            ) : (
                <Card className="border-none shadow-3xl bg-card/60 backdrop-blur-2xl rounded-[2rem] overflow-hidden">
                    <CardContent className="p-0">
                        <Table>
                            <TableHeader>
                                <TableRow className="border-primary/5">
                                    <TableHead className="text-start px-8 font-black text-xs uppercase tracking-widest text-muted-foreground">
                                        {text.name}
                                    </TableHead>
                                    <TableHead className="text-start font-black text-xs uppercase tracking-widest text-muted-foreground">
                                        {text.role}
                                    </TableHead>
                                    <TableHead className="text-start font-black text-xs uppercase tracking-widest text-muted-foreground">
                                        {text.status}
                                    </TableHead>
                                    <TableHead className="px-8" />
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {members.map((member) => {
                                    const owner = member.role === "OWNER";
                                    return (
                                        <TableRow key={member.id} className="border-primary/5">
                                            <TableCell className="px-8">
                                                <div className="flex items-center gap-3">
                                                    <div className="h-9 w-9 rounded-xl bg-primary/10 flex items-center justify-center font-black text-primary">
                                                        {member.name?.charAt(0).toUpperCase() || <User className="h-4 w-4" />}
                                                    </div>
                                                    <div>
                                                        <div className="font-bold flex items-center gap-2">
                                                            {member.name || "—"}
                                                            {owner && <ShieldCheck className="h-4 w-4 text-amber-500" />}
                                                        </div>
                                                        <div className="text-xs text-muted-foreground font-mono" dir="ltr">
                                                            {member.email}
                                                        </div>
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                {owner ? (
                                                    <Badge className="bg-amber-500/10 text-amber-600 border-none font-black text-[10px] rounded-full">
                                                        {text.roles.OWNER}
                                                    </Badge>
                                                ) : (
                                                    <select
                                                        value={member.role}
                                                        disabled={busyId === member.id}
                                                        onChange={(event) =>
                                                            void patchMember(member, { role: event.target.value as Role })
                                                        }
                                                        className="h-9 rounded-lg border border-input bg-background px-2 text-sm font-bold"
                                                    >
                                                        <option value="STAFF">{text.roles.STAFF}</option>
                                                        <option value="MANAGER">{text.roles.MANAGER}</option>
                                                        <option value="ADMIN">{text.roles.ADMIN}</option>
                                                    </select>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <span
                                                    className={
                                                        "rounded-full px-2 py-0.5 text-[11px] font-bold " +
                                                        (member.isActive
                                                            ? "bg-emerald-500/10 text-emerald-600"
                                                            : "bg-destructive/10 text-destructive")
                                                    }
                                                >
                                                    {member.isActive ? text.active : text.inactive}
                                                </span>
                                            </TableCell>
                                            <TableCell className="px-8 text-end">
                                                {!owner && (
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className="font-bold text-xs gap-1"
                                                        disabled={busyId === member.id}
                                                        onClick={() =>
                                                            void patchMember(member, { isActive: !member.isActive })
                                                        }
                                                    >
                                                        <RefreshCw className={"h-3 w-3 " + (busyId === member.id ? "animate-spin" : "")} />
                                                        {member.isActive ? text.deactivate : text.activate}
                                                    </Button>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                        {members.length <= 1 && (
                            <p className="p-8 text-center font-bold text-muted-foreground">{text.empty}</p>
                        )}
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
