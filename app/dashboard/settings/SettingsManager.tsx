"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, RefreshCw, Settings, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n/context";
import { api, ApiError } from "@/lib/api/v1";

type Me = {
    id: string;
    email: string;
    name: string | null;
    role: string;
    tenantId: string;
};

type Member = {
    id: string;
    email: string;
    name: string | null;
    role: string;
    isActive: boolean;
};

const TEXT = {
    en: {
        title: "Settings",
        subtitle: "Your account and the people who work in this shop.",
        account: "Your account",
        name: "Name",
        email: "Email",
        role: "Role",
        tenant: "Shop id",
        team: "Team",
        add: "Add a team member",
        password: "Temporary password",
        save: "Add member",
        saving: "Adding...",
        cancel: "Cancel",
        empty: "No team members yet.",
        loading: "Loading...",
        retry: "Try again",
        readOnly: "Your name and email are set at sign-up; editing them is not built yet.",
        count: (n: number) => `${n} member${n === 1 ? "" : "s"}`,
        inactive: "inactive",
    },
    ar: {
        title: "الإعدادات",
        subtitle: "حسابك والأشخاص الذين يعملون في المتجر.",
        account: "حسابك",
        name: "الاسم",
        email: "البريد الإلكتروني",
        role: "الدور",
        tenant: "معرّف المتجر",
        team: "الفريق",
        add: "إضافة عضو",
        password: "كلمة مرور مؤقتة",
        save: "إضافة العضو",
        saving: "جارٍ الإضافة...",
        cancel: "إلغاء",
        empty: "لا يوجد أعضاء بعد.",
        loading: "جارٍ التحميل...",
        retry: "حاول مرة أخرى",
        readOnly: "اسمك وبريدك محددان عند التسجيل، وتعديلهما غير متاح بعد.",
        count: (n: number) => `${n} عضو`,
        inactive: "موقوف",
    },
};

const ROLES = [
    { value: "STAFF", en: "Staff", ar: "موظف" },
    { value: "MANAGER", en: "Manager", ar: "مدير" },
    { value: "ADMIN", en: "Admin", ar: "مسؤول" },
    { value: "OWNER", en: "Owner", ar: "المالك" },
];

const emptyForm = { name: "", email: "", password: "", role: "STAFF" };

export function SettingsManager() {
    const { locale } = useI18n();
    const isArabic = locale === "ar";
    const text = TEXT[isArabic ? "ar" : "en"];

    const [me, setMe] = useState<Me | null>(null);
    const [members, setMembers] = useState<Member[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [formOpen, setFormOpen] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const [saving, setSaving] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [profile, team] = await Promise.all([
                api<Me>("/auth/me"),
                api<Member[]>("/users"),
            ]);
            setMe(profile);
            setMembers(team);
        } catch (cause) {
            setError(cause instanceof ApiError ? cause.message : "Could not load settings");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    async function submit(event: React.FormEvent) {
        event.preventDefault();
        setSaving(true);
        setFormError(null);
        try {
            const created = await api<{ id: string; email: string; name: string | null; role: string }>(
                "/users",
                {
                    method: "POST",
                    body: JSON.stringify({
                        email: form.email,
                        password: form.password,
                        name: form.name || undefined,
                        role: form.role,
                    }),
                }
            );
            setMembers((current) => [
                ...current,
                { id: created.id, email: created.email, name: created.name, role: created.role, isActive: true },
            ]);
            setForm(emptyForm);
            setFormOpen(false);
        } catch (cause) {
            setFormError(cause instanceof ApiError ? cause.message : "Could not add the member");
        } finally {
            setSaving(false);
        }
    }

    const roleLabel = (role: string) => {
        const match = ROLES.find((option) => option.value === role);
        return match ? (isArabic ? match.ar : match.en) : role;
    };

    return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 space-y-6 text-start">
            <div>
                <h1 className="text-3xl font-bold flex items-center gap-3">
                    <Settings className="h-7 w-7 text-primary" />
                    {text.title}
                </h1>
                <p className="text-muted-foreground mt-1">{text.subtitle}</p>
            </div>

            {error && (
                <Card>
                    <CardContent className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 py-6">
                        <p className="text-sm text-destructive">{error}</p>
                        <Button variant="outline" onClick={() => void load()} className="gap-2">
                            <RefreshCw className="h-4 w-4" />
                            {text.retry}
                        </Button>
                    </CardContent>
                </Card>
            )}

            <Card>
                <CardHeader>
                    <CardTitle className="text-lg">{text.account}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    {loading ? (
                        <div className="h-16 rounded-lg bg-muted animate-pulse" />
                    ) : me ? (
                        <>
                            <dl className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <dt className="text-xs text-muted-foreground">{text.name}</dt>
                                    <dd className="font-medium">{me.name ?? "—"}</dd>
                                </div>
                                <div>
                                    <dt className="text-xs text-muted-foreground">{text.email}</dt>
                                    <dd className="font-medium">{me.email}</dd>
                                </div>
                                <div>
                                    <dt className="text-xs text-muted-foreground">{text.role}</dt>
                                    <dd className="font-medium">{roleLabel(me.role)}</dd>
                                </div>
                                <div>
                                    <dt className="text-xs text-muted-foreground">{text.tenant}</dt>
                                    <dd className="font-mono text-xs break-all">{me.tenantId}</dd>
                                </div>
                            </dl>
                            <p className="text-xs text-muted-foreground">{text.readOnly}</p>
                        </>
                    ) : null}
                </CardContent>
            </Card>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="text-lg flex items-center gap-2">
                        <Users className="h-5 w-5" />
                        {text.team}
                    </CardTitle>
                    <div className="flex items-center gap-3">
                        <span className="text-sm text-muted-foreground">{text.count(members.length)}</span>
                        <Button size="sm" onClick={() => setFormOpen((open) => !open)} className="gap-2">
                            <Plus className="h-4 w-4" />
                            {text.add}
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    {formOpen && (
                        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2 rounded-lg border p-4">
                            <div className="space-y-2">
                                <Label htmlFor="member-name">{text.name}</Label>
                                <Input
                                    id="member-name"
                                    value={form.name}
                                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="member-email">{text.email}</Label>
                                <Input
                                    id="member-email"
                                    type="email"
                                    required
                                    value={form.email}
                                    onChange={(event) => setForm({ ...form, email: event.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="member-password">{text.password}</Label>
                                <Input
                                    id="member-password"
                                    type="password"
                                    required
                                    minLength={8}
                                    value={form.password}
                                    onChange={(event) => setForm({ ...form, password: event.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="member-role">{text.role}</Label>
                                <select
                                    id="member-role"
                                    value={form.role}
                                    onChange={(event) => setForm({ ...form, role: event.target.value })}
                                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                                >
                                    {ROLES.filter((option) => option.value !== "OWNER").map((option) => (
                                        <option key={option.value} value={option.value}>
                                            {isArabic ? option.ar : option.en}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            {formError && <p className="sm:col-span-2 text-sm text-destructive">{formError}</p>}
                            <div className="sm:col-span-2 flex gap-3">
                                <Button type="submit" disabled={saving}>
                                    {saving ? text.saving : text.save}
                                </Button>
                                <Button type="button" variant="ghost" onClick={() => setFormOpen(false)}>
                                    {text.cancel}
                                </Button>
                            </div>
                        </form>
                    )}

                    {loading ? (
                        <div className="space-y-3">
                            {[0, 1].map((row) => (
                                <div key={row} className="h-12 rounded-lg bg-muted animate-pulse" />
                            ))}
                        </div>
                    ) : members.length === 0 ? (
                        <p className="text-sm text-muted-foreground">{text.empty}</p>
                    ) : (
                        <ul className="divide-y">
                            {members.map((member) => (
                                <li
                                    key={member.id}
                                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 py-3"
                                >
                                    <div>
                                        <p className="font-medium">
                                            {member.name ?? member.email}
                                            {!member.isActive && (
                                                <span className="ms-2 text-xs text-destructive">{text.inactive}</span>
                                            )}
                                        </p>
                                        <p className="text-xs text-muted-foreground">{member.email}</p>
                                    </div>
                                    <span className="text-sm text-muted-foreground">{roleLabel(member.role)}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
