import * as xlsx from 'xlsx';
import * as fs from 'fs';

const data = [
  {
    Name: 'Test Plumber',
    Address: '123 Test St',
    Email: 'test.plumber@example.com',
    Category: 'Plumbing',
    City: 'Hyderabad',
    'Mobile Number': '1234567890',
    'Sub Category': 'Emergency',
    'Sub Address': 'Ameerpet',
    'Company Name': 'Test Plumb Co'
  },
  {
    Name: 'Electrician Joe',
    Address: '456 Lightning Rd',
    Email: 'joe.electric@example.com',
    Category: 'Electrical',
    City: 'Hyderabad',
    'Mobile Number': '0987654321',
    'Company Name': 'Joe Electric'
  },
  // Invalid row missing email
  {
    Name: 'Bad Provider',
    Address: 'Nowhere',
    Category: 'Misc',
    City: 'Hyderabad'
  }
];

const ws = xlsx.utils.json_to_sheet(data);
const wb = xlsx.utils.book_new();
xlsx.utils.book_append_sheet(wb, ws, "Providers");
xlsx.writeFile(wb, "test_providers.xlsx");
console.log("Mock excel file test_providers.xlsx created.");
