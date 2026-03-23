import * as xlsx from 'xlsx';

const data = [
  {
    // Row 1: Everything correct + Optional Email
    Name: 'Complete Provider',
    Address: '123 Main St',
    Category: 'Plumbing',
    City: 'Hyderabad',
    Email: 'complete@example.com',
    'Mobile Number': '1234567890',
    'Sub Category': 'Emergency',
    'Sub Address': 'Ameerpet',
    'Company Name': 'Complete Plumb Co'
  },
  {
    // Row 2: No Email, Only Mandatory Fields (Different Order)
    City: 'Hyderabad',
    Category: 'Cleaning',
    Address: '456 Dirt Rd',
    Name: 'No Email Cleaners'
  },
  {
    // Row 3: Missing Mandatory City (Should fail)
    Name: 'No City Provider',
    Address: '789 Missing Rd',
    Category: 'Painting',
    Email: 'nocity@example.com'
  },
  {
    // Row 4: Extra ignored columns, plus an invalid email (should fall back and insert anyway)
    Name: 'Extra Columns Provider',
    Address: '101 Boulevard',
    Category: 'Electrical',
    City: 'Hyderabad',
    Email: 'invalid-email-format',
    'Extra Column 1': 'Should be ignored',
    'Secret Notes': 'Also ignored'
  }
];

const ws = xlsx.utils.json_to_sheet(data);
const wb = xlsx.utils.book_new();
xlsx.utils.book_append_sheet(wb, ws, "Providers");
xlsx.writeFile(wb, "flexible_test_providers.xlsx");
console.log("Mock excel file flexible_test_providers.xlsx created.");
