import { useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export default function ShadcnWorkspace() {
  const [filter, setFilter] = useState("");
  const items = ["Button", "Card", "Tabs", "Alert"].filter((item) =>
    item.toLowerCase().includes(filter.toLowerCase()),
  );

  return (
    <div className="mx-auto max-w-xl p-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Component Inventory</CardTitle>
            <Badge variant="secondary">{items.length} shown</Badge>
          </div>
          <CardDescription>Offline shimmed shadcn components</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter components..."
          />
          <Tabs defaultValue="list">
            <TabsList>
              <TabsTrigger value="list">List</TabsTrigger>
              <TabsTrigger value="status">Status</TabsTrigger>
            </TabsList>
            <TabsContent value="list">
              <div className="flex flex-wrap gap-2 pt-2">
                {items.map((name) => (
                  <Button key={name} variant="outline" size="sm" className={cn("font-mono")}>
                    {name}
                  </Button>
                ))}
              </div>
            </TabsContent>
            <TabsContent value="status">
              <Alert className="mt-2">
                <AlertTitle>Ready</AlertTitle>
                <AlertDescription>All UI primitives resolved from local shims.</AlertDescription>
              </Alert>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
