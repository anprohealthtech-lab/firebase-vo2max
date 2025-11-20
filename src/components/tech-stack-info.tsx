import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Layers, Palette, BarChart3, Code2 } from "lucide-react";

export function TechStackInfo() {
    return (
        <div className="grid gap-6 md:grid-cols-1">
            <Card>
                <CardHeader>
                    <div className="flex items-center gap-2">
                        <Code2 className="h-6 w-6 text-primary" />
                        <CardTitle className="font-headline text-xl">Application Architecture & Tech Stack</CardTitle>
                    </div>
                    <CardDescription>
                        A detailed overview of the UI components, styling, and graphing libraries used in this application.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-8">

                    {/* ShadCN UI Section */}
                    <section className="space-y-4">
                        <div className="flex items-center gap-2">
                            <Layers className="h-5 w-5 text-accent" />
                            <h3 className="text-lg font-semibold font-headline">ShadCN UI Framework</h3>
                        </div>
                        <p className="text-sm text-muted-foreground">
                            The foundation of the user interface is <strong>ShadCN UI</strong>. This is not a traditional component library but a collection of beautifully designed, reusable components that we own and customize.
                        </p>
                        <div className="grid gap-4 md:grid-cols-2">
                            <div className="bg-muted/50 p-4 rounded-lg space-y-2">
                                <h4 className="font-medium text-sm">Key Components</h4>
                                <ul className="text-sm text-muted-foreground space-y-2 list-disc pl-4">
                                    <li><strong>Card:</strong> Used for distinct sections and containers.</li>
                                    <li><strong>Button:</strong> Handles all interactive actions.</li>
                                    <li><strong>Alert:</strong> Displays file info and error messages.</li>
                                    <li><strong>Tabs:</strong> Organizes Dashboard vs. Raw Data views.</li>
                                    <li><strong>Table:</strong> Displays detailed row-by-row analysis.</li>
                                    <li><strong>Progress:</strong> Visual feedback for simulation.</li>
                                    <li><strong>Skeleton:</strong> Loading states for better UX.</li>
                                </ul>
                            </div>
                            <div className="bg-muted/50 p-4 rounded-lg space-y-2">
                                <h4 className="font-medium text-sm">Icons</h4>
                                <p className="text-sm text-muted-foreground">
                                    Using <strong>Lucide React</strong> for all iconography (e.g., UploadCloud, Flame, BarChart), ensuring a consistent and lightweight visual language.
                                </p>
                            </div>
                        </div>
                    </section>

                    <Separator />

                    {/* Tailwind CSS Section */}
                    <section className="space-y-4">
                        <div className="flex items-center gap-2">
                            <Palette className="h-5 w-5 text-accent" />
                            <h3 className="text-lg font-semibold font-headline">Styling with Tailwind CSS</h3>
                        </div>
                        <p className="text-sm text-muted-foreground">
                            Styling is managed by <strong>Tailwind CSS</strong>, a utility-first framework allowing rapid development directly in JSX.
                        </p>
                        <div className="grid gap-4 md:grid-cols-2">
                            <div className="bg-muted/50 p-4 rounded-lg space-y-2">
                                <h4 className="font-medium text-sm">Theming System</h4>
                                <ul className="text-sm text-muted-foreground space-y-2 list-disc pl-4">
                                    <li><strong>CSS Variables:</strong> Defined in <code>globals.css</code> for dynamic theming.</li>
                                    <li><strong>Colors:</strong> Using HSL values for easy theme switching.
                                        <div className="flex gap-2 mt-2">
                                            <div className="flex items-center gap-1"><div className="w-3 h-3 rounded-full bg-primary"></div><span className="text-xs">Primary</span></div>
                                            <div className="flex items-center gap-1"><div className="w-3 h-3 rounded-full bg-accent"></div><span className="text-xs">Accent</span></div>
                                        </div>
                                    </li>
                                    <li><strong>Dark Mode:</strong> Native support via the <code>.dark</code> class override.</li>
                                </ul>
                            </div>
                            <div className="bg-muted/50 p-4 rounded-lg space-y-2">
                                <h4 className="font-medium text-sm">Typography</h4>
                                <p className="text-sm text-muted-foreground">
                                    Using <strong>Inter</strong> from Google Fonts for a modern, clean aesthetic across both body text and headlines.
                                </p>
                            </div>
                        </div>
                    </section>

                    <Separator />

                    {/* Recharts Section */}
                    <section className="space-y-4">
                        <div className="flex items-center gap-2">
                            <BarChart3 className="h-5 w-5 text-accent" />
                            <h3 className="text-lg font-semibold font-headline">Data Visualization (Recharts)</h3>
                        </div>
                        <p className="text-sm text-muted-foreground">
                            All charts are built with <strong>Recharts</strong>, wrapped in custom components to integrate seamlessly with the application's theme.
                        </p>
                        <div className="bg-muted/50 p-4 rounded-lg space-y-2">
                            <h4 className="font-medium text-sm">Chart Implementations</h4>
                            <ul className="text-sm text-muted-foreground space-y-2 list-disc pl-4">
                                <li><strong>UtilizationChart:</strong> Stacked bar chart for fat/carb use over time.</li>
                                <li><strong>HrUtilizationChart:</strong> Average utilization across heart rate zones.</li>
                                <li><strong>SequentialHrChart:</strong> Substrate utilization vs. individual heart rate points.</li>
                            </ul>
                            <p className="text-sm text-muted-foreground mt-2 italic">
                                *Charts automatically inherit theme colors (e.g., --chart-1, --chart-2) via the ChartContainer component.
                            </p>
                        </div>
                    </section>

                </CardContent>
            </Card>
        </div>
    );
}
