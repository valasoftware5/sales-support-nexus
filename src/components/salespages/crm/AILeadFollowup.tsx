import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  AlertTriangle,
  ArrowUpRight,
  Bot,
  CalendarClock,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  MessageSquareText,
  Phone,
  ShieldCheck,
  Sparkles,
  Target,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/useAuth";
import { recommendLeadFollowUp } from "@/lib/lead-followup.functions";
import {
  canUseSalesFollowUpAdvisor,
  leadFollowUpInputSchema,
  type LeadFollowUpRecommendation,
} from "@/lib/lead-followup";

const initialForm = {
  contactName: "",
  company: "",
  stage: "new" as const,
  source: "not_provided" as const,
  dealValue: "",
  daysSinceLastContact: "",
  lastInteraction: "",
  objective: "",
};

const priorityDisplay = {
  urgent: { label: "Urgent", style: "border-destructive/40 bg-destructive/10 text-destructive" },
  high: { label: "High priority", style: "border-status-warning/40 bg-status-warning/10 text-status-warning" },
  normal: { label: "Normal priority", style: "border-status-info/40 bg-status-info/10 text-status-info" },
  low: { label: "Low priority", style: "border-status-success/40 bg-status-success/10 text-status-success" },
};

const channelLabels = {
  call: "Phone call",
  email: "Email",
  whatsapp: "WhatsApp",
  linkedin: "LinkedIn",
  meeting: "Meeting",
  other: "Other channel",
};

const RecommendationCard = ({ recommendation }: { recommendation: LeadFollowUpRecommendation }) => {
  const priority = priorityDisplay[recommendation.priority];

  return (
    <Card className="bento-card overflow-hidden border-border/70 bg-card/85">
      <CardHeader className="gap-4 border-b border-border/70 pb-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-medium text-primary">
            <Sparkles className="size-4" />
            Recommended next move
          </div>
          <Badge variant="outline" className={priority.style}>
            {priority.label}
          </Badge>
        </div>
        <div>
          <CardTitle className="text-xl leading-snug text-foreground">{recommendation.action}</CardTitle>
          <CardDescription className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="inline-flex items-center gap-1.5">
              <CalendarClock className="size-4" />
              {recommendation.timing}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Phone className="size-4" />
              {channelLabels[recommendation.channel]}
            </span>
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="space-y-5 pt-5">
        <section aria-labelledby="recommendation-reason" className="space-y-2">
          <h3 id="recommendation-reason" className="text-sm font-semibold text-foreground">Why this is the priority</h3>
          <p className="text-sm leading-6 text-muted-foreground">{recommendation.rationale}</p>
        </section>
        <section aria-labelledby="suggested-follow-up" className="space-y-2">
          <h3 id="suggested-follow-up" className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <MessageSquareText className="size-4 text-primary" />
            Suggested message
          </h3>
          <blockquote className="rounded-xl border border-border/70 bg-surface-2/70 p-4 text-sm leading-6 text-foreground">
            {recommendation.suggestedMessage}
          </blockquote>
        </section>
        <section className="rounded-xl border border-border/70 bg-surface/60 p-4">
          <h3 className="mb-1 text-sm font-semibold text-foreground">If there is no reply</h3>
          <p className="text-sm leading-6 text-muted-foreground">{recommendation.followUpIfNoResponse}</p>
        </section>
        <p className="flex items-start gap-2 text-xs leading-5 text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-status-success" />
          Guidance only. Review it before taking any action; nothing is sent or saved automatically.
        </p>
      </CardContent>
    </Card>
  );
};

const AILeadFollowup = () => {
  const { user, roles } = useAuth();
  const submitRecommendation = useServerFn(recommendLeadFollowUp);
  const mutation = useMutation({ mutationFn: submitRecommendation });
  const [form, setForm] = useState(initialForm);
  const [validationMessage, setValidationMessage] = useState<string | null>(null);
  const isManager = canUseSalesFollowUpAdvisor(roles);
  const result = mutation.data;
  const recommendation = result?.ok ? result.recommendation : null;
  const errorMessage = result?.ok === false
    ? result.message
    : mutation.isError
      ? "The recommendation could not be confirmed. Your details are still here; review before submitting again."
      : null;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidationMessage(null);
    mutation.reset();

    const parsedInput = leadFollowUpInputSchema.safeParse({
      ...form,
      dealValue: form.dealValue.trim() ? Number(form.dealValue) : null,
      daysSinceLastContact: form.daysSinceLastContact.trim()
        ? Number(form.daysSinceLastContact)
        : null,
      lastInteraction: form.lastInteraction.trim(),
      objective: form.objective.trim(),
    });

    if (!parsedInput.success) {
      setValidationMessage("Check the required lead details and make sure numeric values are valid.");
      return;
    }

    mutation.mutate({ data: parsedInput.data });
  };

  const updateForm = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  if (!isManager) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="space-y-2">
          <Badge variant="outline" className="gap-1.5 border-primary/30 bg-primary/10 text-primary">
            <Bot className="size-3.5" /> AI Follow-up Advisor
          </Badge>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Prioritize your next lead follow-up</h1>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
            Add the latest lead context and get one practical, prioritized next step.
          </p>
        </div>
        <Card className="bento-card border-border/70 bg-card/85">
          <CardContent className="flex items-start gap-4 p-6">
            <div className="icon3d grid size-11 shrink-0 place-items-center rounded-xl text-primary">
              <ShieldCheck className="size-5" />
            </div>
            <div className="space-y-1">
              <h2 className="font-semibold text-foreground">Manager access required</h2>
              <p className="text-sm leading-6 text-muted-foreground">
                {user
                  ? "This advisor is available to Sales Support Managers and workspace admins."
                  : "Sign in with a Sales Support Manager or workspace admin account to use this advisor."}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Badge variant="outline" className="gap-1.5 border-primary/30 bg-primary/10 text-primary">
          <Bot className="size-3.5" /> AI Follow-up Advisor
        </Badge>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Prioritize your next lead follow-up</h1>
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">
          Share the current lead context. The advisor will recommend one priority, a realistic timing window,
          and a draft message for your review.
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
        <Card className="bento-card border-border/70 bg-card/85">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Target className="size-5 text-primary" /> Lead details
            </CardTitle>
            <CardDescription>Only the details you enter here are used for this recommendation.</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-5" onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="follow-up-contact">Contact name *</Label>
                  <Input
                    id="follow-up-contact"
                    autoComplete="off"
                    maxLength={120}
                    placeholder="e.g. Jordan Lee"
                    value={form.contactName}
                    onChange={(event) => updateForm("contactName", event.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="follow-up-company">Company *</Label>
                  <Input
                    id="follow-up-company"
                    autoComplete="organization"
                    maxLength={160}
                    placeholder="Company name"
                    value={form.company}
                    onChange={(event) => updateForm("company", event.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Lead stage</Label>
                  <Select value={form.stage} onValueChange={(value) => updateForm("stage", value as typeof form.stage)}>
                    <SelectTrigger aria-label="Lead stage"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="new">New</SelectItem>
                      <SelectItem value="contacted">Contacted</SelectItem>
                      <SelectItem value="qualified">Qualified</SelectItem>
                      <SelectItem value="proposal">Proposal</SelectItem>
                      <SelectItem value="negotiation">Negotiation</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Lead source</Label>
                  <Select value={form.source} onValueChange={(value) => updateForm("source", value as typeof form.source)}>
                    <SelectTrigger aria-label="Lead source"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="not_provided">Not provided</SelectItem>
                      <SelectItem value="website">Website</SelectItem>
                      <SelectItem value="referral">Referral</SelectItem>
                      <SelectItem value="linkedin">LinkedIn</SelectItem>
                      <SelectItem value="phone">Phone</SelectItem>
                      <SelectItem value="email">Email</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="follow-up-value">Estimated deal value</Label>
                  <Input
                    id="follow-up-value"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    max="1000000000"
                    step="any"
                    placeholder="Optional"
                    value={form.dealValue}
                    onChange={(event) => updateForm("dealValue", event.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">Use your team’s usual currency.</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="follow-up-days">Days since last contact</Label>
                  <Input
                    id="follow-up-days"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    max="3650"
                    step="1"
                    placeholder="Leave blank if unknown"
                    value={form.daysSinceLastContact}
                    onChange={(event) => updateForm("daysSinceLastContact", event.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="follow-up-interaction">Last conversation or signal</Label>
                <Textarea
                  id="follow-up-interaction"
                  maxLength={1800}
                  placeholder="What did the lead ask, share, or agree to?"
                  rows={4}
                  value={form.lastInteraction}
                  onChange={(event) => updateForm("lastInteraction", event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="follow-up-objective">Goal or current concern</Label>
                <Textarea
                  id="follow-up-objective"
                  maxLength={1200}
                  placeholder="What outcome are you working toward, or what is blocking progress?"
                  rows={3}
                  value={form.objective}
                  onChange={(event) => updateForm("objective", event.target.value)}
                />
              </div>

              {(validationMessage || errorMessage) && (
                <div role="alert" className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                  {validationMessage ?? errorMessage}
                </div>
              )}

              <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={mutation.isPending}>
                {mutation.isPending ? <LoaderCircle className="animate-spin" /> : <Sparkles />}
                {mutation.isPending ? "Prioritizing follow-up…" : "Generate recommendation"}
                {!mutation.isPending && <ArrowUpRight className="ml-1" />}
              </Button>
              <p className="text-xs leading-5 text-muted-foreground">
                Recommendations are generated on request and are not saved to the CRM or sent to the lead.
              </p>
            </form>
          </CardContent>
        </Card>

        <div aria-live="polite" className="space-y-4">
          {mutation.isPending ? (
            <Card className="bento-card border-primary/20 bg-card/85">
              <CardContent className="flex min-h-72 flex-col items-center justify-center gap-4 p-8 text-center">
                <div className="icon3d--accent grid size-14 place-items-center rounded-2xl text-primary">
                  <LoaderCircle className="size-6 animate-spin" />
                </div>
                <div className="space-y-1">
                  <h2 className="font-semibold text-foreground">Reviewing the lead context</h2>
                  <p className="max-w-sm text-sm leading-6 text-muted-foreground">
                    Comparing the stage, timing, and conversation details to prioritize one practical next step.
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : recommendation ? (
            <RecommendationCard recommendation={recommendation} />
          ) : errorMessage ? (
            <Card className="bento-card border-destructive/25 bg-card/85">
              <CardContent className="flex min-h-56 items-center gap-4 p-6">
                <div className="grid size-11 shrink-0 place-items-center rounded-xl border border-destructive/30 bg-destructive/10 text-destructive">
                  <AlertTriangle className="size-5" />
                </div>
                <div className="space-y-1">
                  <h2 className="font-semibold text-foreground">Recommendation unavailable</h2>
                  <p className="text-sm leading-6 text-muted-foreground">{errorMessage}</p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="bento-card border-border/70 bg-card/85">
              <CardContent className="flex min-h-80 flex-col items-center justify-center gap-4 p-8 text-center">
                <div className="icon3d grid size-14 place-items-center rounded-2xl text-primary">
                  <CheckCircle2 className="size-6" />
                </div>
                <div className="space-y-1">
                  <h2 className="font-semibold text-foreground">Your next move will appear here</h2>
                  <p className="max-w-sm text-sm leading-6 text-muted-foreground">
                    Add a lead’s current context, then generate a single prioritized follow-up recommendation.
                  </p>
                </div>
                <div className="mt-2 flex flex-wrap justify-center gap-2 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface/60 px-3 py-1.5">
                    <Clock3 className="size-3.5" /> Timing
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface/60 px-3 py-1.5">
                    <MessageSquareText className="size-3.5" /> Suggested message
                  </span>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default AILeadFollowup;