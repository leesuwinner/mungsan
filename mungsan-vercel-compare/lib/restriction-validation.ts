import {requiredText} from './input-text';
import {z} from 'zod';
export const restrictionSchema=z.object({suspended:z.boolean(),expected:z.boolean(),reason:requiredText(5,500)}).strict();
