import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';

/** Central prices per level, with how many unfinished cohorts follow them or have their own price. */
export interface LevelPrice {
  id: string;
  language: string;
  level_key: string;
  code: string | null;
  name: string;
  price_course: number;
  price_book: number;
  cohorts_following: number;
  cohorts_own: number;
}
export async function levelPrices(centreId: string): Promise<LevelPrice[]> {
  return unwrap(await supabase.rpc('level_prices', { p_centre: centreId })) as unknown as LevelPrice[];
}
/** Owner: central price of a level. Only new enrolments use it. */
export async function setLevelPrices(levelId: string, course: number, book: number): Promise<LevelPrice> {
  return unwrap(await supabase.rpc('set_level_prices', { p_level: levelId, p_price_course: course, p_price_book: book })) as unknown as LevelPrice;
}
/** Owner: own price of a cohort (null = central price). `kept` = students already enrolled who keep their price. */
export async function setClassPrices(classId: string, course: number | null, book: number | null) {
  return unwrap(
    await supabase.rpc('set_class_prices', { p_class: classId, p_price_course: course as number, p_price_book: book as number }),
  ) as unknown as { price_course: number; price_book: number; own_course: boolean; own_book: boolean; kept: number };
}
