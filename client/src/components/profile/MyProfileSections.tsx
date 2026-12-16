"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Employee } from "@/hooks/employees/useEmployees";
import { AboutTab } from "./EmployeeProfileAboutTab";
import { EmployeeJobTab, EmployeeProfileTab } from "./EmployeeProfileDetailTabs";
import {
    EmployeeAssetsTab,
    EmployeeDocumentsTab,
} from "./EmployeeProfileResourceTabs";

export type MyProfileSection = "about" | "profile" | "job" | "documents" | "assets";

const PROFILE_TABS: { section: MyProfileSection; label: string }[] = [
    { section: "about", label: "About" },
    { section: "profile", label: "Profile" },
    { section: "job", label: "Job" },
    { section: "documents", label: "Documents" },
    { section: "assets", label: "Assets" },
];

export function MyProfileSections({
    employee,
    section,
}: {
    employee: Employee;
    section: MyProfileSection;
}) {
    return (
        <Tabs defaultValue={section} className="gap-4">
            <TabsList aria-label="Employee profile pages" className="h-auto w-full justify-start gap-5 overflow-x-auto rounded-lg border border-border bg-card px-3 py-0">
                {PROFILE_TABS.map((tab) => (
                    <TabsTrigger
                        key={tab.section}
                        value={tab.section}
                        className="shrink-0 rounded-none border-b-2 border-transparent px-1 py-3 text-xs font-medium uppercase text-muted-foreground data-[state=active]:border-primary data-[state=active]:text-foreground"
                    >
                        {tab.label}
                    </TabsTrigger>
                ))}
            </TabsList>
            <TabsContent value="about"><AboutTab employee={employee} editable /></TabsContent>
            <TabsContent value="profile"><EmployeeProfileTab employee={employee} editable /></TabsContent>
            <TabsContent value="job"><EmployeeJobTab employee={employee} editable /></TabsContent>
            <TabsContent value="documents">
                <EmployeeDocumentsTab employeeId={employee.id} />
            </TabsContent>
            <TabsContent value="assets"><EmployeeAssetsTab /></TabsContent>
        </Tabs>
    );
}
