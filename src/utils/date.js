
function formatDate(dateInput) {
  if (!dateInput) return dateInput;

  const dateStr = String(dateInput).trim();

  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return dateStr;
  }

  let date;

  if (/^\d+$/.test(dateStr)) {
    const asNumber = Number(dateStr);
    if (dateStr.length === 10) {
      date = new Date(asNumber * 1000);
    } else {
      date = new Date(asNumber);
    }
  } else {
    date = new Date(dateStr);
  }

  if (isNaN(date.getTime())) {
    throw new Error(`Invalid date format: ${dateStr}. Expected YYYY-MM-DD or unix seconds`);
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

module.exports = {
  formatDate,
};

