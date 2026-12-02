"use client";

import { Bank, Global, ProfileCircle, Wallet } from "iconsax-reactjs";
import { useState } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import { FormField } from "@/components/ui/form-field";
import { Label } from "@/components/ui/label";
import { RadioCardGroup } from "@/components/ui/radio-card-group";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function ChoiceDemos() {
  const [destination, setDestination] = useState("wallet");
  const [region, setRegion] = useState("nigeria");
  const [method, setMethod] = useState("fixed");
  const [idType, setIdType] = useState("bvn");

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap gap-x-10 gap-y-4">
        <div className="flex items-center gap-2.5">
          <Checkbox id="ds-remember" defaultChecked />
          <Label htmlFor="ds-remember" className="font-normal text-text">
            Remember for 30 days
          </Label>
        </div>
        <div className="flex items-center gap-2.5">
          <Checkbox id="ds-terms" />
          <Label htmlFor="ds-terms" className="font-normal text-text">
            I agree to the terms
          </Label>
        </div>
        <div className="flex items-center gap-2.5">
          <Checkbox id="ds-disabled" disabled />
          <Label htmlFor="ds-disabled" className="font-normal text-text">
            Disabled
          </Label>
        </div>
      </div>

      <div className="flex flex-col gap-4 sm:max-w-md">
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor="ds-notify-split" className="font-normal text-text">
            Email me when a split runs
          </Label>
          <Switch id="ds-notify-split" defaultChecked />
        </div>
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor="ds-notify-low" className="font-normal text-text">
            Low balance alerts
          </Label>
          <Switch id="ds-notify-low" />
        </div>
      </div>

      <FormField label="Where should this money go?" group>
        <RadioCardGroup
          value={destination}
          onValueChange={setDestination}
          options={[
            {
              value: "wallet",
              title: "Move to Wallet",
              description: "Keep it inside PaySplit for savings, bills or goals.",
              icon: <Wallet size={20} variant="Bulk" />,
            },
            {
              value: "beneficiary",
              title: "Send to Beneficiary",
              description: "Transfer to an external bank account.",
              icon: <Bank size={20} variant="Bulk" />,
            },
          ]}
        />
      </FormField>

      <FormField label="Select verification region" group>
        <RadioCardGroup
          value={region}
          onValueChange={setRegion}
          options={[
            {
              value: "nigeria",
              title: "Nigeria Identity",
              description: "BVN or NIN",
              icon: <ProfileCircle size={20} variant="Bulk" />,
            },
            {
              value: "international",
              title: "International ID",
              description: "Passport or driver's licence",
              icon: <Global size={20} variant="Bulk" />,
            },
          ]}
        />
      </FormField>

      <div className="flex flex-wrap gap-8">
        <FormField label="Split method" group>
          <SegmentedControl
            value={method}
            onValueChange={setMethod}
            options={[
              { value: "fixed", label: "Fixed" },
              { value: "percentage", label: "Percentage" },
            ]}
          />
        </FormField>
        <FormField label="ID type" group>
          <SegmentedControl
            value={idType}
            onValueChange={setIdType}
            options={[
              { value: "bvn", label: "BVN" },
              { value: "nin", label: "NIN" },
            ]}
          />
        </FormField>
      </div>

      <Tabs defaultValue="all">
        <TabsList aria-label="Transaction filter">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="wallets">Wallets</TabsTrigger>
          <TabsTrigger value="beneficiaries">Beneficiaries</TabsTrigger>
        </TabsList>
        <TabsContent value="all" className="text-sm text-text-muted">
          Every incoming salary and outgoing split.
        </TabsContent>
        <TabsContent value="wallets" className="text-sm text-text-muted">
          Moves into your PaySplit wallets.
        </TabsContent>
        <TabsContent value="beneficiaries" className="text-sm text-text-muted">
          Transfers to external bank accounts.
        </TabsContent>
      </Tabs>
    </div>
  );
}
