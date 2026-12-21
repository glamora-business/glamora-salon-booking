import { CLIENT_TAG_LABEL, isClientTag, SAFETY_TAGS } from "@app/core";
import { Badge, cn } from "@/components/ui";

/** Client tags as badges. Safety tags (allergy, sensitive skin, patch test) are amber so they are not missed. */
export function ClientTagBadges({ tags, className }: { tags?: string[] | null; className?: string }) {
  const known = (tags ?? []).filter(isClientTag);
  if (!known.length) return null;
  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {known.map((t) => (
        <Badge key={t} tone={SAFETY_TAGS.includes(t) ? "amber" : "brand"}>
          {CLIENT_TAG_LABEL[t]}
        </Badge>
      ))}
    </div>
  );
}
