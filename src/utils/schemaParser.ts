import type {
  ConfigFormValues,
  ParsedSchemaField,
  SchemaFieldType,
} from '@/src/types/commerce';

export interface ParsedConfigSchema {
  fields: ParsedSchemaField[];
  parseError: string | null;
}

function asObject(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function mapSchemaFieldType(
  rawType: string,
  format?: string,
  hasEnum?: boolean,
): SchemaFieldType {
  const normalizedType = rawType.toLowerCase().trim();
  const normalizedFormat = (format ?? '').toLowerCase().trim();

  if (
    normalizedType === 'color' ||
    normalizedType === 'colour' ||
    normalizedFormat === 'color' ||
    normalizedFormat === 'colour'
  ) {
    return 'color';
  }

  if (hasEnum || normalizedType === 'select' || normalizedType === 'enum') {
    return 'select';
  }

  if (normalizedType === 'boolean' || normalizedType === 'bool') {
    return 'boolean';
  }

  if (normalizedType === 'number' || normalizedType === 'integer') {
    return 'number';
  }

  if (normalizedType === 'string' || normalizedType === 'text') {
    return 'text';
  }

  return 'unsupported';
}

function normalizeDefaultValue(
  type: SchemaFieldType,
  rawDefault: unknown,
  options?: string[],
): string | number | boolean {
  if (type === 'boolean') {
    return typeof rawDefault === 'boolean' ? rawDefault : false;
  }
  if (type === 'number') {
    return typeof rawDefault === 'number' && Number.isFinite(rawDefault)
      ? rawDefault
      : 0;
  }
  if (type === 'color') {
    if (typeof rawDefault === 'string' && /^#[0-9a-fA-F]{6}$/.test(rawDefault.trim())) {
      return rawDefault.trim();
    }
    return '#1d4ed8';
  }
  if (type === 'select') {
    if (typeof rawDefault === 'string' && (!options || options.includes(rawDefault))) {
      return rawDefault;
    }
    return options && options.length > 0 ? options[0] : '';
  }
  return typeof rawDefault === 'string' ? rawDefault : '';
}

export function parseConfigSchemaJson(
  rawSchema: string | Record<string, unknown> | null | undefined,
): ParsedConfigSchema {
  if (!rawSchema) {
    return { fields: [], parseError: null };
  }

  let parsed: unknown = rawSchema;
  if (typeof rawSchema === 'string') {
    const trimmed = rawSchema.trim();
    if (!trimmed) {
      return { fields: [], parseError: null };
    }
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return {
        fields: [],
        parseError: 'Component ConfigSchemaJson is not valid JSON.',
      };
    }
  }

  const rootObj = asObject(parsed);
  const fields: ParsedSchemaField[] = [];

  if (rootObj && asObject(rootObj.properties)) {
    const properties = asObject(rootObj.properties)!;
    const requiredSet = new Set<string>(
      Array.isArray(rootObj.required)
        ? rootObj.required.filter((item): item is string => typeof item === 'string')
        : [],
    );

    for (const [key, propValue] of Object.entries(properties)) {
      const prop = asObject(propValue);
      if (!prop) {
        fields.push({
          key,
          label: key,
          type: 'unsupported',
          rawType: typeof propValue,
          required: requiredSet.has(key),
        });
        continue;
      }

      const rawType =
        typeof prop.type === 'string'
          ? prop.type
          : Array.isArray(prop.enum)
            ? 'select'
            : 'unknown';
      const format =
        typeof prop.format === 'string'
          ? prop.format
          : typeof prop['x-fieldType'] === 'string'
            ? prop['x-fieldType']
            : undefined;
      const options = Array.isArray(prop.enum)
        ? prop.enum.map((item) => String(item))
        : Array.isArray(prop.options)
          ? prop.options.map((item) => String(item))
          : undefined;

      const type = mapSchemaFieldType(rawType, format, Boolean(options?.length));

      fields.push({
        key,
        label:
          typeof prop.title === 'string' && prop.title.trim()
            ? prop.title.trim()
            : typeof prop.label === 'string' && prop.label.trim()
              ? prop.label.trim()
              : key,
        type,
        rawType: format ? `${rawType} (${format})` : rawType,
        required: requiredSet.has(key) || prop.required === true,
        description:
          typeof prop.description === 'string' ? prop.description.trim() : undefined,
        defaultValue: normalizeDefaultValue(type, prop.default, options),
        options,
        min: typeof prop.minimum === 'number' ? prop.minimum : undefined,
        max: typeof prop.maximum === 'number' ? prop.maximum : undefined,
      });
    }

    return { fields, parseError: null };
  }

  const fieldArray = Array.isArray(parsed)
    ? parsed
    : rootObj && Array.isArray(rootObj.fields)
      ? rootObj.fields
      : null;

  if (fieldArray) {
    for (const item of fieldArray) {
      const itemObj = asObject(item);
      if (!itemObj) continue;

      const key =
        typeof itemObj.name === 'string'
          ? itemObj.name
          : typeof itemObj.key === 'string'
            ? itemObj.key
            : '';
      if (!key) continue;

      const rawType = typeof itemObj.type === 'string' ? itemObj.type : 'unknown';
      const format =
        typeof itemObj.format === 'string' ? itemObj.format : undefined;
      const options = Array.isArray(itemObj.options)
        ? itemObj.options.map((opt) => String(opt))
        : Array.isArray(itemObj.enum)
          ? itemObj.enum.map((opt) => String(opt))
          : undefined;

      const type = mapSchemaFieldType(rawType, format, Boolean(options?.length));

      fields.push({
        key,
        label:
          typeof itemObj.label === 'string' && itemObj.label.trim()
            ? itemObj.label.trim()
            : typeof itemObj.title === 'string' && itemObj.title.trim()
              ? itemObj.title.trim()
              : key,
        type,
        rawType,
        required: itemObj.required === true,
        description:
          typeof itemObj.description === 'string'
            ? itemObj.description.trim()
            : undefined,
        defaultValue: normalizeDefaultValue(
          type,
          itemObj.defaultValue ?? itemObj.default,
          options,
        ),
        options,
        min: typeof itemObj.min === 'number' ? itemObj.min : undefined,
        max: typeof itemObj.max === 'number' ? itemObj.max : undefined,
      });
    }

    return { fields, parseError: null };
  }

  return {
    fields: [],
    parseError: 'Unsupported ConfigSchemaJson structure.',
  };
}

export function buildInitialFormValues(fields: ParsedSchemaField[]): ConfigFormValues {
  const values: ConfigFormValues = {};
  for (const field of fields) {
    if (field.type === 'unsupported') continue;
    values[field.key] =
      field.defaultValue !== undefined
        ? field.defaultValue
        : normalizeDefaultValue(field.type, undefined, field.options);
  }
  return values;
}

export function validateSchemaValues(
  fields: ParsedSchemaField[],
  values: ConfigFormValues,
): Record<string, string> {
  const errors: Record<string, string> = {};

  for (const field of fields) {
    if (field.type === 'unsupported') continue;

    const val = values[field.key];

    if (field.required) {
      if (field.type === 'text' || field.type === 'select' || field.type === 'color') {
        if (typeof val !== 'string' || val.trim().length === 0) {
          errors[field.key] = `${field.label} is required.`;
          continue;
        }
      } else if (field.type === 'number') {
        if (typeof val !== 'number' || Number.isNaN(val)) {
          errors[field.key] = `${field.label} is required.`;
          continue;
        }
      }
    }

    if (field.type === 'number' && typeof val === 'number' && !Number.isNaN(val)) {
      if (field.min !== undefined && val < field.min) {
        errors[field.key] = `${field.label} must be at least ${field.min}.`;
      } else if (field.max !== undefined && val > field.max) {
        errors[field.key] = `${field.label} must be at most ${field.max}.`;
      }
    }

    if (
      field.type === 'color' &&
      typeof val === 'string' &&
      val.trim() &&
      !/^#[0-9a-fA-F]{6}$/.test(val.trim())
    ) {
      errors[field.key] = `${field.label} must be a 6-digit hex colour (e.g. #1d4ed8).`;
    }
  }

  return errors;
}
