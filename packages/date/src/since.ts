/* -------------------------------------------------------------------

                       🗲 Storm Software - Stryke

 This code was released as part of the Stryke project. Stryke
 is maintained by Storm Software under the Apache-2.0 license, and is
 free for commercial and private use. For more information, please visit
 our licensing page at https://stormsoftware.com/licenses/projects/stryke.

 Website:                  https://stormsoftware.com
 Repository:               https://github.com/storm-software/stryke
 Documentation:            https://docs.stormsoftware.com/projects/stryke
 Contact:                  https://stormsoftware.com/contact

 SPDX-License-Identifier:  Apache-2.0

 ------------------------------------------------------------------- */

/**
 * Returns a string representing the difference between the current date and the given date.
 *
 * @remarks
 * This function returns a string representing the difference between the current date and the given date.
 * The string is formatted to be human-readable and concise.
 *
 * @example
 * ```ts
 * const now = new Date();
 * const date = new Date(now.getTime() - 1000);
 * const since = since(date);
 * console.log(since); // "1 second"
 * ```
 *
 * @param date - The date to compare to the current date.
 * @returns A string representing the difference between the current date and the given date.
 */
export function since(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();

  const diffInSeconds = diff / 1000;
  const diffInMinutes = diffInSeconds / 60;
  const diffInHours = diffInMinutes / 60;
  const diffInDays = diffInHours / 24;
  const diffInYears = diffInDays / 365;
  const diffInMonths = diffInDays / 30;
  const diffInWeeks = diffInDays / 7;

  if (diffInYears > 1) {
    return `${Math.floor(diffInYears)} years`;
  } else if (diffInMonths > 1) {
    return `${Math.floor(diffInMonths)} months`;
  } else if (diffInWeeks > 1) {
    return `${Math.floor(diffInWeeks)} weeks`;
  } else if (diffInDays > 1) {
    return `${Math.floor(diffInDays)} days`;
  } else if (diffInHours > 1) {
    return `${Math.floor(diffInHours)} hours`;
  } else if (diffInMinutes > 1) {
    return `${Math.floor(diffInMinutes)} minutes`;
  } else if (diffInSeconds > 1) {
    return `${Math.floor(diffInSeconds)} seconds`;
  } else {
    return `${Math.floor(diff)} milliseconds`;
  }
}

/**
 * Returns the elapsed time since the given date, in seconds.
 *
 * @remarks
 * Fractional seconds are preserved. A date in the future yields a negative number.
 *
 * @example
 * ```ts
 * const now = new Date();
 * const date = new Date(now.getTime() - 1500);
 * console.log(sinceInSeconds(date)); // 1.5
 * ```
 *
 * @param date - The date to compare to the current date.
 * @returns The difference in seconds.
 */
export function sinceInSeconds(date: Date): number {
  const now = new Date();
  const diff = now.getTime() - date.getTime();

  return diff / 1000;
}

/**
 * Returns the elapsed time since the given date, in minutes.
 *
 * @remarks
 * Fractional minutes are preserved. A date in the future yields a negative number.
 *
 * @example
 * ```ts
 * const now = new Date();
 * const date = new Date(now.getTime() - 90_000);
 * console.log(sinceInMinutes(date)); // 1.5
 * ```
 *
 * @param date - The date to compare to the current date.
 * @returns The difference in minutes.
 */
export function sinceInMinutes(date: Date): number {
  const now = new Date();
  const diff = now.getTime() - date.getTime();

  return diff / 60000;
}

/**
 * Returns the elapsed time since the given date, in hours.
 *
 * @remarks
 * Fractional hours are preserved. A date in the future yields a negative number.
 *
 * @example
 * ```ts
 * const now = new Date();
 * const date = new Date(now.getTime() - 5_400_000);
 * console.log(sinceInHours(date)); // 1.5
 * ```
 *
 * @param date - The date to compare to the current date.
 * @returns The difference in hours.
 */
export function sinceInHours(date: Date): number {
  const now = new Date();
  const diff = now.getTime() - date.getTime();

  return diff / 3600000;
}

/**
 * Returns the elapsed time since the given date, in days.
 *
 * @remarks
 * A day is 86,400,000 milliseconds. Fractional days are preserved. A date in the future yields a negative number.
 *
 * @example
 * ```ts
 * const now = new Date();
 * const date = new Date(now.getTime() - 129_600_000);
 * console.log(sinceInDays(date)); // 1.5
 * ```
 *
 * @param date - The date to compare to the current date.
 * @returns The difference in days.
 */
export function sinceInDays(date: Date): number {
  const now = new Date();
  const diff = now.getTime() - date.getTime();

  return diff / 86400000;
}

/**
 * Returns the elapsed time since the given date, in years.
 *
 * @remarks
 * A year is treated as 365 days (31,536,000,000 milliseconds). Leap years are not accounted for. Fractional years are preserved. A date in the future yields a negative number.
 *
 * @example
 * ```ts
 * const now = new Date();
 * const date = new Date(now.getTime() - 47_304_000_000);
 * console.log(sinceInYears(date)); // 1.5
 * ```
 *
 * @param date - The date to compare to the current date.
 * @returns The difference in years.
 */
export function sinceInYears(date: Date): number {
  const now = new Date();
  const diff = now.getTime() - date.getTime();

  return diff / 31536000000;
}

/**
 * Returns the elapsed time since the given date, in months.
 *
 * @remarks
 * A month is the average Gregorian month, 2,629,746,000 milliseconds (365.2425 / 12 days). Calendar month boundaries are not used. Fractional months are preserved. A date in the future yields a negative number.
 *
 * @example
 * ```ts
 * const now = new Date();
 * const date = new Date(now.getTime() - 3_944_619_000);
 * console.log(sinceInMonths(date)); // 1.5
 * ```
 *
 * @param date - The date to compare to the current date.
 * @returns The difference in months.
 */
export function sinceInMonths(date: Date): number {
  const now = new Date();
  const diff = now.getTime() - date.getTime();

  return diff / 2629746000;
}

/**
 * Returns the elapsed time since the given date, in weeks.
 *
 * @remarks
 * A week is 604,800,000 milliseconds. Fractional weeks are preserved. A date in the future yields a negative number.
 *
 * @example
 * ```ts
 * const now = new Date();
 * const date = new Date(now.getTime() - 907_200_000);
 * console.log(sinceInWeeks(date)); // 1.5
 * ```
 *
 * @param date - The date to compare to the current date.
 * @returns The difference in weeks.
 */
export function sinceInWeeks(date: Date): number {
  const now = new Date();
  const diff = now.getTime() - date.getTime();

  return diff / 604800000;
}

/**
 * Returns the elapsed time since the given date, in milliseconds.
 *
 * @remarks
 * This is `Date.now()` minus the given date's epoch milliseconds. A date in the future yields a negative number.
 *
 * @example
 * ```ts
 * const now = new Date();
 * const date = new Date(now.getTime() - 250);
 * console.log(sinceInMilliseconds(date)); // 250
 * ```
 *
 * @param date - The date to compare to the current date.
 * @returns The difference in milliseconds.
 */
export function sinceInMilliseconds(date: Date): number {
  const now = new Date();
  const diff = now.getTime() - date.getTime();

  return diff;
}
