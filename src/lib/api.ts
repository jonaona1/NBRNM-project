
const API = 'https://sporedi.nbrm.mk/to/api/public/';

export type Deadline = {
  deadlineMonths: number;
};

export type IncomeType = {
  incomeTypeId: number;
  description: string;
  isActive: boolean;
};

// Reusable function for official National Bank APIs
export async function fetchAPI<T>(
  endpoint: string,
  method: 'GET' | 'POST' = 'GET',
  body: object = {}
): Promise<T[]> {
  const controller = new AbortController();

  const timer = setTimeout(
    () => controller.abort(),
    10000
  );

  try {
    const response = await fetch(API + endpoint, {
      method,
      headers: {
        Accept: 'application/json',
        ...(method === 'POST'
          ? { 'Content-Type': 'application/json' }
          : {}),
      },
      ...(method === 'POST'
        ? { body: JSON.stringify(body) }
        : {}),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(
        `${endpoint}: HTTP ${response.status}`
      );
    }

    const json = await response.json();

    if (
      json.isSuccess === false ||
      json.data?.isSuccess === false
    ) {
      throw new Error(`${endpoint}: API error`);
    }

    const data = Array.isArray(json.data)
      ? json.data
      : json.data?.data;

    if (!Array.isArray(data)) {
      throw new Error(
        `${endpoint}: Invalid response format`
      );
    }

    return data as T[];
  } finally {
    clearTimeout(timer);
  }
}

// Loan repayment periods
export async function getLoanDeadlines() {
  const data = await fetchAPI<Deadline>(
    'loanDeadlineMonths'
  );

  return data
    .map(item => item.deadlineMonths)
    .filter(months => Number.isInteger(months) && months > 0)
    .sort((a, b) => a - b);
}

// Deposit periods
export async function getDepositDeadlines() {
  const data = await fetchAPI<Deadline>(
    'depositDeadlineMonths'
  );

  return data
    .map(item => item.deadlineMonths)
    .filter(months => Number.isInteger(months) && months >= 0)
    .sort((a, b) => a - b);
}

// Active income categories
export async function getIncomeTypes() {
  const data = await fetchAPI<IncomeType>(
    'incomeType'
  );

  return data.filter(item => item.isActive);
}
