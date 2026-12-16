// Types for the generated profile-validator.js (precompiled with ajv standalone by scripts/gen-validator.mjs).
export interface SchemaError {
  instancePath: string;
  schemaPath: string;
  keyword: string;
  params: Record<string, unknown>;
  message?: string;
  parentSchema?: { description?: string };
}
export interface ProfileValidator {
  (data: unknown): boolean;
  errors?: SchemaError[] | null;
}
export const validate: ProfileValidator;
export default validate;
