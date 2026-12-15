"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarDays, Languages, Moon, PencilLine, Sun } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { NativeSelect } from "@/components/ui/native-select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    DATE_FORMATS,
    DATE_FORMAT_EVENT,
    DEFAULT_DATE_FORMAT,
    DISPLAY_MODE_EVENT,
    DISPLAY_MODE_KEY,
    LANGUAGE_KEY,
    THEME_COLOR_EVENT,
    THEME_COLORS,
    getDateFormat,
    getThemeColor,
    saveDateFormat,
    saveDisplayMode,
    saveThemeColor,
    type DateFormat,
    type ThemeColor,
} from "@/lib/user-preferences";

type PreferenceSection = "general" | "appearance";
type Preferences = {
    language: "en";
    dateFormat: DateFormat;
    themeColor: ThemeColor;
    isDark: boolean;
};

const SECTION_LABELS: Record<PreferenceSection, string> = {
    general: "General",
    appearance: "Appearance",
};

function readPreferences(): Preferences {
    let isDark = document.documentElement.classList.contains("dark");
    try {
        const savedMode = window.localStorage.getItem(DISPLAY_MODE_KEY);
        if (savedMode === "dark" || savedMode === "light") isDark = savedMode === "dark";
    } catch {
        // Defaults are retained when browser storage is unavailable.
    }

    return {
        language: "en",
        dateFormat: getDateFormat(),
        themeColor: getThemeColor(),
        isDark,
    };
}

function PreferenceCard({
    section,
    onEdit,
    children,
}: {
    section: PreferenceSection;
    onEdit: () => void;
    children: React.ReactNode;
}) {
    const isAppearance = section === "appearance";
    return (
        <section className="rounded-md border border-border bg-card">
            <header className="flex items-start justify-between gap-4 px-5 py-5">
                <div>
                    <h2 className="text-lg font-semibold">{SECTION_LABELS[section]}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {isAppearance
                            ? "Customize your app display mode and theme color."
                            : "Customize your app language and date format."}
                    </p>
                </div>
                <Button type="button" variant="ghost" size="sm" onClick={onEdit} aria-label={`Edit ${SECTION_LABELS[section]}`}>
                    <PencilLine className="size-4" />
                    Edit
                </Button>
            </header>
            <div className="grid gap-6 px-5 pb-5 sm:grid-cols-2">{children}</div>
        </section>
    );
}

function PreferenceValue({ label, icon, children }: { label: string; icon: React.ReactNode; children: React.ReactNode }) {
    return (
        <div>
            <p className="text-sm text-muted-foreground">{label}</p>
            <div className="mt-1 flex items-center gap-2 text-base font-medium">
                {icon}
                {children}
            </div>
        </div>
    );
}

export default function UserPreferencesPage() {
    const [activeSection, setActiveSection] = useState<PreferenceSection>("general");
    const [preferences, setPreferences] = useState<Preferences>({
        language: "en",
        dateFormat: DEFAULT_DATE_FORMAT,
        themeColor: "blue",
        isDark: false,
    });
    const [draft, setDraft] = useState(preferences);
    const [editing, setEditing] = useState<PreferenceSection | null>(null);

    useEffect(() => {
        const refresh = () => setPreferences(readPreferences());
        refresh();
        window.addEventListener("storage", refresh);
        window.addEventListener(DATE_FORMAT_EVENT, refresh);
        window.addEventListener(THEME_COLOR_EVENT, refresh);
        window.addEventListener(DISPLAY_MODE_EVENT, refresh);
        return () => {
            window.removeEventListener("storage", refresh);
            window.removeEventListener(DATE_FORMAT_EVENT, refresh);
            window.removeEventListener(THEME_COLOR_EVENT, refresh);
            window.removeEventListener(DISPLAY_MODE_EVENT, refresh);
        };
    }, []);

    function openEditor(section: PreferenceSection) {
        setDraft(preferences);
        setEditing(section);
    }

    function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        try {
            if (editing === "general") {
                window.localStorage.setItem(LANGUAGE_KEY, draft.language);
                document.documentElement.lang = draft.language;
                saveDateFormat(draft.dateFormat);
            } else if (editing === "appearance") {
                saveThemeColor(draft.themeColor);
                saveDisplayMode(draft.isDark);
            }
            setPreferences(draft);
            setEditing(null);
            toast.success("Preferences saved.");
        } catch {
            toast.error("Could not save preferences. Check browser storage and try again.");
        }
    }

    return (
        <div className="min-h-full border-t-4 border-primary">
            <div className="mx-auto w-full max-w-[1500px] px-4 py-7 sm:px-6 lg:px-8 lg:py-8">
                <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm text-sky-500 hover:text-sky-400">
                    <ArrowLeft className="size-4" />
                    Back to Application
                </Link>
                <header className="mt-6">
                    <h1 className="text-2xl font-semibold">User Preferences</h1>
                    <p className="mt-1 text-base text-muted-foreground">
                        Here you can manage all your personal settings like general, appearance, etc.
                    </p>
                </header>

                <div className="mt-8 grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
                    <Tabs value={activeSection} onValueChange={(value) => setActiveSection(value as PreferenceSection)}>
                        <TabsList aria-label="Preference categories" className="flex h-auto w-full flex-col items-stretch gap-0 rounded-md border border-border bg-card p-3">
                            {(["general", "appearance"] as const).map((section) => (
                                <TabsTrigger
                                    key={section}
                                    value={section}
                                    className="justify-start rounded-md px-3 py-4 text-left text-base font-normal text-foreground data-[state=active]:bg-primary/15 data-[state=active]:font-medium"
                                >
                                    {SECTION_LABELS[section]}
                                </TabsTrigger>
                            ))}
                        </TabsList>
                    </Tabs>

                    <div className="min-w-0">
                        {activeSection === "general" ? (
                            <PreferenceCard section="general" onEdit={() => openEditor("general")}>
                                <PreferenceValue label="App language" icon={<Languages className="size-4 text-muted-foreground" />}>
                                    English
                                </PreferenceValue>
                                <PreferenceValue label="Date format" icon={<CalendarDays className="size-4 text-muted-foreground" />}>
                                    {preferences.dateFormat}
                                </PreferenceValue>
                            </PreferenceCard>
                        ) : (
                            <PreferenceCard section="appearance" onEdit={() => openEditor("appearance")}>
                                <PreferenceValue label="Theme color" icon={<span className="size-5 rounded-md" style={{ backgroundColor: THEME_COLORS.find(({ id }) => id === preferences.themeColor)?.swatch }} />}>
                                    {THEME_COLORS.find(({ id }) => id === preferences.themeColor)?.label}
                                </PreferenceValue>
                                <PreferenceValue
                                    label="Display mode"
                                    icon={preferences.isDark
                                        ? <Moon className="size-5 text-muted-foreground" />
                                        : <Sun className="size-5 text-muted-foreground" />}
                                >
                                    {preferences.isDark ? "Dark" : "Light"}
                                </PreferenceValue>
                            </PreferenceCard>
                        )}
                    </div>
                </div>
            </div>

            <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Edit {editing ? SECTION_LABELS[editing] : "Preferences"}</DialogTitle>
                        <DialogDescription>Changes are applied to your PeopleSync interface.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={save} className="space-y-4">
                        {editing === "general" && (
                            <>
                                <label className="block space-y-2 text-sm font-medium">
                                    App language
                                    <NativeSelect
                                        className="w-full"
                                        aria-label="App language"
                                        value={draft.language}
                                        onChange={(event) => setDraft((current) => ({ ...current, language: event.target.value as "en" }))}
                                    >
                                        <option value="en">English</option>
                                    </NativeSelect>
                                    <span className="block text-xs font-normal text-muted-foreground">English is the currently supported app language.</span>
                                </label>
                                <label className="block space-y-2 text-sm font-medium">
                                    Date format
                                    <NativeSelect
                                        className="w-full"
                                        aria-label="Date format"
                                        value={draft.dateFormat}
                                        onChange={(event) => setDraft((current) => ({ ...current, dateFormat: event.target.value as DateFormat }))}
                                    >
                                        {DATE_FORMATS.map((format) => <option key={format} value={format}>{format}</option>)}
                                    </NativeSelect>
                                </label>
                            </>
                        )}
                        {editing === "appearance" && (
                            <>
                                <label className="block space-y-2 text-sm font-medium">
                                    Theme color
                                    <NativeSelect
                                        className="w-full"
                                        aria-label="Theme color"
                                        value={draft.themeColor}
                                        onChange={(event) => setDraft((current) => ({ ...current, themeColor: event.target.value as ThemeColor }))}
                                    >
                                        {THEME_COLORS.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
                                    </NativeSelect>
                                </label>
                                <label className="block space-y-2 text-sm font-medium">
                                    Display mode
                                    <NativeSelect
                                        className="w-full"
                                        aria-label="Display mode"
                                        value={draft.isDark ? "dark" : "light"}
                                        onChange={(event) => setDraft((current) => ({ ...current, isDark: event.target.value === "dark" }))}
                                    >
                                        <option value="light">Light</option>
                                        <option value="dark">Dark</option>
                                    </NativeSelect>
                                </label>
                            </>
                        )}
                        <div className="flex justify-end gap-2 border-t border-border pt-4">
                            <Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
                            <Button type="submit">Save changes</Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
