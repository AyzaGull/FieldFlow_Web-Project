export interface Health {
  status: string;
  database: string;
  serverTimeUtc: string;
}

export interface Meta {
  companyTimeZone: string;
  /** "Today" for the business (yyyy-MM-dd). Use this, not the browser clock, for default dates. */
  today: string;
  serverTimeUtc: string;
}
