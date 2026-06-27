-- Get all unpaid invoices
SELECT * FROM invoices WHERE payment_status = 'unpaid';

-- Get tasks due today
SELECT * FROM tasks WHERE due_date = CURRENT_DATE;

-- Get revenue by date
SELECT DATE(invoice_date), SUM(total_amount) FROM invoices
GROUP BY DATE(invoice_date)
ORDER BY DATE(invoice_date) DESC;

-- List all accounts by type
SELECT type, code, name FROM accounts ORDER BY type, code;

-- Journal entries with line totals
SELECT je.id, je.entry_date, je.description,
       SUM(jel.debit) AS total_debit, SUM(jel.credit) AS total_credit
FROM journal_entries je
JOIN journal_entry_lines jel ON jel.journal_entry_id = je.id
GROUP BY je.id, je.entry_date, je.description
ORDER BY je.entry_date DESC;
