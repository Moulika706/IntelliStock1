// server/services/contextTagService.js
// Returns context tags for any given date — Indian festival calendar + salary week + weekend

const INDIAN_FESTIVALS = [
  // 2024
  { name: 'Makar Sankranti', date: '2024-01-15', tier: 2 },
  { name: 'Republic Day', date: '2024-01-26', tier: 1 },
  { name: 'Maha Shivaratri', date: '2024-03-08', tier: 2 },
  { name: 'Holi', date: '2024-03-25', tier: 2 },
  { name: 'Ugadi', date: '2024-04-09', tier: 1 },
  { name: 'Rama Navami', date: '2024-04-17', tier: 1 },
  { name: 'Eid ul-Fitr', date: '2024-04-10', tier: 2 },
  { name: 'Independence Day', date: '2024-08-15', tier: 1 },
  { name: 'Raksha Bandhan', date: '2024-08-19', tier: 2 },
  { name: 'Ganesh Chaturthi', date: '2024-09-07', tier: 2 },
  { name: 'Gandhi Jayanti', date: '2024-10-02', tier: 1 },
  { name: 'Navratri', date: '2024-10-03', tier: 2 },
  { name: 'Dussehra', date: '2024-10-12', tier: 2 },
  { name: 'Eid ul-Adha', date: '2024-06-17', tier: 2 },
  { name: 'Diwali', date: '2024-10-31', tier: 2 },
  { name: 'Chhath Puja', date: '2024-11-07', tier: 2 },
  { name: 'Christmas', date: '2024-12-25', tier: 1 },
  { name: 'New Year Eve', date: '2024-12-31', tier: 1 },
  // 2025
  { name: 'Makar Sankranti', date: '2025-01-14', tier: 2 },
  { name: 'Republic Day', date: '2025-01-26', tier: 1 },
  { name: 'Maha Shivaratri', date: '2025-02-26', tier: 2 },
  { name: 'Holi', date: '2025-03-14', tier: 2 },
  { name: 'Ugadi', date: '2025-03-30', tier: 1 },
  { name: 'Rama Navami', date: '2025-04-06', tier: 1 },
  { name: 'Eid ul-Fitr', date: '2025-03-31', tier: 2 },
  { name: 'Independence Day', date: '2025-08-15', tier: 1 },
  { name: 'Raksha Bandhan', date: '2025-08-09', tier: 2 },
  { name: 'Ganesh Chaturthi', date: '2025-08-27', tier: 2 },
  { name: 'Navratri', date: '2025-09-22', tier: 2 },
  { name: 'Dussehra', date: '2025-10-01', tier: 2 },
  { name: 'Diwali', date: '2025-10-22', tier: 2 },
  { name: 'Chhath Puja', date: '2025-10-28', tier: 2 },
  { name: 'Christmas', date: '2025-12-25', tier: 1 },
  { name: 'New Year Eve', date: '2025-12-31', tier: 1 },
  // 2026
  { name: 'Makar Sankranti', date: '2026-01-14', tier: 2 },
  { name: 'Republic Day', date: '2026-01-26', tier: 1 },
  { name: 'Maha Shivaratri', date: '2026-02-15', tier: 2 },
  { name: 'Holi', date: '2026-03-03', tier: 2 },
  { name: 'Eid ul-Fitr', date: '2026-03-20', tier: 2 },
  { name: 'Ugadi', date: '2026-03-19', tier: 1 },
  { name: 'Independence Day', date: '2026-08-15', tier: 1 },
  { name: 'Ganesh Chaturthi', date: '2026-08-16', tier: 2 },
  { name: 'Diwali', date: '2026-11-10', tier: 2 },
  { name: 'Christmas', date: '2026-12-25', tier: 1 },
  { name: 'New Year Eve', date: '2026-12-31', tier: 1 },
];

function getContextTags(date = new Date()) {
  const d = new Date(date);
  const dayOfMonth = d.getDate();
  const dayOfWeek = d.getDay(); // 0=Sun, 6=Sat

  const is_weekend = dayOfWeek === 0 || dayOfWeek === 6;
  const is_salary_week = dayOfMonth >= 1 && dayOfMonth <= 7; // most Indian salaries credited 1st–3rd

  // Find nearest festival within 14 days
  let festival_name = null;
  let festival_tier = 0;
  let festival_proximity_days = 999;

  for (const fest of INDIAN_FESTIVALS) {
    const festDate = new Date(fest.date);
    const diffMs = festDate - d;
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays >= 0 && diffDays <= 14 && diffDays < festival_proximity_days) {
      festival_proximity_days = diffDays;
      festival_name = fest.name;
      festival_tier = fest.tier;
    }
    // Also check within 2 days after (festival lingering effect)
    if (diffDays >= -2 && diffDays < 0 && festival_proximity_days === 999) {
      festival_proximity_days = 0;
      festival_name = fest.name;
      festival_tier = fest.tier;
    }
  }

  return {
    is_weekend,
    is_salary_week,
    festival_name,
    festival_tier,
    festival_proximity_days: festival_proximity_days === 999 ? null : festival_proximity_days,
    is_festival_week: festival_proximity_days <= 7,
    week_of_year: getWeekOfYear(d),
    month_of_year: d.getMonth() + 1,
    day_of_week: dayOfWeek
  };
}

function getWeekOfYear(date) {
  const start = new Date(date.getFullYear(), 0, 1);
  const diff = date - start + (start.getTimezoneOffset() - date.getTimezoneOffset()) * 60 * 1000;
  return Math.ceil(diff / (7 * 24 * 60 * 60 * 1000));
}

// Get festival multiplier for procurement
function getFestivalDemandMultiplier(festival_tier, festival_proximity_days) {
  if (!festival_proximity_days || festival_proximity_days > 14) return 1.0;
  if (festival_tier === 2) return festival_proximity_days <= 7 ? 1.8 : 1.4;
  if (festival_tier === 1) return festival_proximity_days <= 7 ? 1.3 : 1.15;
  return 1.0;
}

module.exports = { getContextTags, getFestivalDemandMultiplier, INDIAN_FESTIVALS };
