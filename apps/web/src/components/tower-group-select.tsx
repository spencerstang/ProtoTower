import { categoryLabels, categorySchema, type TowerCategory } from "@protostack/tower-engine";

export function TowerGroupSelect({
  category,
  required = false,
}: {
  category?: TowerCategory | null | undefined;
  required?: boolean;
}) {
  return (
    <label>
      Tower group
      <select name="category" defaultValue={category ?? ""} required={required}>
        <option value="">{required ? "Choose a group" : "Ungrouped"}</option>
        {categorySchema.options.map((key) => (
          <option key={key} value={key}>
            {categoryLabels[key]}
          </option>
        ))}
      </select>
    </label>
  );
}
