// --- Populate dropdown ---
window.addEventListener('DOMContentLoaded', () => {
  const dropdown = document.getElementById('goodsDescription');
  goodsList.forEach(item => {
    const opt = document.createElement('option');
    opt.textContent = item.description;
    opt.value = item.description;
    opt.dataset.hsn = item.hsn;
    opt.dataset.rate = item.rate;
    opt.dataset.gst = item.gst;
    dropdown.appendChild(opt);
  });

  // initial preview update
  updatePreview();
});

// --- Auto-fill item meta when selected ---
document.getElementById('goodsDescription').addEventListener('change', function() {
  const opt = this.options[this.selectedIndex];
  document.getElementById('hsnCode').value = opt.dataset.hsn || '';
  document.getElementById('gstPercent').value = opt.dataset.gst || '';
  document.getElementById('rate').value = opt.dataset.rate || '';
  document.getElementById('totalValue').value = '';
});

// --- Invoice number generation ---
document.getElementById('invoiceDate').addEventListener('input', generateInvoiceNo);
document.getElementById('invoiceSerial').addEventListener('input', generateInvoiceNo);

function generateInvoiceNo() {
  const dateValue = document.getElementById('invoiceDate').value;
  const serialValue = document.getElementById('invoiceSerial').value;
  if (!dateValue || !serialValue) {
    document.getElementById('invoiceNo').value = '';
    updatePreview();
    return;
  }
  const [year, month] = dateValue.split('-');
  const serialFormatted = serialValue.toString().padStart(2, '0');
  const invoiceNo = `NSAS/${year}/${month}/${serialFormatted}`;
  document.getElementById('invoiceNo').value = invoiceNo;
  updatePreview();
}

// --- Date format helper function ---
function formatPreviewDate(dateString) {
    if (!dateString) return '';
    // Expected format is YYYY-MM-DD from the input
    const parts = dateString.split('-');
    if (parts.length === 3) {
        // Change to DD-MM-YYYY
        return `${parts[2]}-${parts[1]}-${parts[0]}`;
    }
    return dateString; // Return original if format is unexpected
}

// --- Live preview updates ---
document.getElementById('invoiceForm').addEventListener('input', updatePreview);

function updatePreview(){
  document.getElementById('prevInvoiceNo').innerText = document.getElementById('invoiceNo').value || '';
  document.getElementById('prevInvoiceDate').innerText = formatPreviewDate(document.getElementById('invoiceDate').value) || '';
  document.getElementById('prevRecipientName').innerText = document.getElementById('recipientName').value || '';
  document.getElementById('prevRecipientAddress').innerText = document.getElementById('recipientAddress').value || '';
  document.getElementById('prevPaymentMode').innerText = document.getElementById('paymentMode').value || '';
}

// --- Items management ---
let itemCount = 0;

document.getElementById('addItem').addEventListener('click', function() {
  const desc = document.getElementById('goodsDescription').value;
  const hsn = document.getElementById('hsnCode').value;
  const gst = parseFloat(document.getElementById('gstPercent').value) || 0;
  const qty = parseFloat(document.getElementById('quantity').value) || 0;
  const totalVal = parseFloat(document.getElementById('totalValue').value) || 0;
  let rate = parseFloat(document.getElementById('rate').value) || 0;

  if (!desc) { alert('Please select an item.'); return; }
  if (qty <= 0) { alert('Quantity must be at least 1.'); return; }
  if (totalVal <= 0) { alert('Enter total value for this line.'); return; }

  // Calculate rate (prefer total input)
  //rate = totalVal / qty;
  const basic1 = totalVal * 100;
  const basic2 = 100 + gst;
  const basicPrice = basic1 / basic2;
  document.getElementById('rate').value = basicPrice.toFixed(2);

  rate = basicPrice / qty;
  const gstValueTotal = basicPrice * gst / 100;
  const halfGst = gstValueTotal / 2;
  const lineTotal = totalVal;

  itemCount++;
  const tbody = document.querySelector('#invoiceTable tbody');
  const tr = document.createElement('tr');
  tr.dataset.line = itemCount;
  tr.innerHTML = `
    <td class="sl">${itemCount}</td>
    <td class="desc">${escapeHtml(desc)}</td>
    <td class="hsn">${hsn}</td>
    <td class="gst">${gst}</td>
    <td class="qty">${qty}</td>
    <td class="rate">${rate.toFixed(2)}</td>
    <td class="basic">${basicPrice.toFixed(2)}</td>
    <td class="sgst">${halfGst.toFixed(2)}</td>
    <td class="cgst">${halfGst.toFixed(2)}</td>
    <td class="total">${lineTotal.toFixed(2)}</td>
    <td class="action"><button class="delete-btn" title="Delete line">✖</button></td>
  `;
  tbody.appendChild(tr);

  // Attach listeners to allow editing of qty, rate or total in-row
  makeRowInteractive(tr, gst);

  updateGrandTotal();

  // Reset item inputs (keep selected product)
  document.getElementById('totalValue').value = '';
});

document.getElementById('clearItems').addEventListener('click', () => {
  if (confirm('Clear all items from invoice?')) {
    document.querySelector('#invoiceTable tbody').innerHTML = '';
    itemCount = 0;
    updateGrandTotal();
  }
});

function makeRowInteractive(tr, gstPercent){
  const qtyCell = tr.querySelector('.qty');
  const rateCell = tr.querySelector('.rate');
  const totalCell = tr.querySelector('.total');
  const basicCell = tr.querySelector('.basic');
  const sgstCell = tr.querySelector('.sgst');
  const cgstCell = tr.querySelector('.cgst');

  qtyCell.contentEditable = "true";
  rateCell.contentEditable = "true";
  totalCell.contentEditable = "true";

  function recalcFromQtyOrTotalOrRate(){
    const qty = parseFloat(qtyCell.innerText) || 0;
    let rate = parseFloat(rateCell.innerText) || 0;
    let total = parseFloat(totalCell.innerText) || 0;

    if (document.activeElement === totalCell){
      if (qty > 0){
        rate = total / qty;
        rateCell.innerText = rate.toFixed(2);
      }
    } else {
      total = rate * qty;
      totalCell.innerText = total.toFixed(2);
    }

    const basicPrice = rate * qty;
    const gstValueTotal = basicPrice * gstPercent / 100;
    const halfGst = gstValueTotal / 2;
    basicCell.innerText = basicPrice.toFixed(2);
    sgstCell.innerText = halfGst.toFixed(2);
    cgstCell.innerText = halfGst.toFixed(2);
    totalCell.innerText = (basicPrice + gstValueTotal).toFixed(2);

    updateGrandTotal();
  }

  qtyCell.addEventListener('input', recalcFromQtyOrTotalOrRate);
  rateCell.addEventListener('input', recalcFromQtyOrTotalOrRate);
  totalCell.addEventListener('input', recalcFromQtyOrTotalOrRate);

  // Delete button
  tr.querySelector('.delete-btn').addEventListener('click', () => {
    tr.remove();
    updateSlNumbers();
    updateGrandTotal();
  });
}

function updateSlNumbers(){
  document.querySelectorAll('#invoiceTable tbody tr').forEach((r,i)=>{
    r.querySelector('.sl').innerText = i+1;
  });
}

function updateGrandTotal(){
  let total = 0;
  document.querySelectorAll('#invoiceTable tbody tr').forEach(row=>{
    total += parseFloat(row.querySelector('.total').innerText) || 0;
  });
  document.getElementById('grandTotal').innerText = total.toFixed(2);
  document.getElementById('totalInWords').innerText = convertNumberToWords(Math.round(total));
}

// --- Number to words (Indian system) ---
function convertNumberToWords(amount){
  const words = ['', 'One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten',
  'Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
  const tens  = ['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];

  if (amount === 0) return 'Rupees Zero Only';

  function numToWords(n){
    if (n < 20) return words[n];
    if (n < 100) return tens[Math.floor(n/10)] + (n%10 ? ' ' + words[n%10] : '');
    if (n < 1000) return words[Math.floor(n/100)] + ' Hundred' + (n%100 ? ' and ' + numToWords(n%100) : '');
    return '';
  }

  let result = '';
  let crore = Math.floor(amount / 10000000);
  if (crore) { result += numToWords(crore) + ' Crore '; amount = amount % 10000000; }
  let lakh = Math.floor(amount / 100000);
  if (lakh) { result += numToWords(lakh) + ' Lakh '; amount = amount % 100000; }
  let thousand = Math.floor(amount / 1000);
  if (thousand) { result += numToWords(thousand) + ' Thousand '; amount = amount % 1000; }
  if (amount) { result += numToWords(amount) + ' '; }
  return 'Rupees ' + result.trim() + ' Only';
}

// --- Escape for HTML injection safety ---
function escapeHtml(str){
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

// --- Save as PDF ---
/*document.getElementById('savePDF').addEventListener('click', () => {
  const invoiceEl = document.getElementById('invoiceContent');
   // Force A4 width for pdf rendering (in pixels, ~794px for portrait at 96dpi)
  invoiceEl.style.width = '794px';
  invoiceEl.style.margin = '0 auto';

  const opt = {
    margin: 0,
    filename: (document.getElementById('invoiceNo').value || 'Invoice') + '.pdf',
    image: { type: 'jpeg', quality: 1 },
    html2canvas: { scale: 2, useCORS: true, scrollX: 0, scrollY: 0, windowWidth: 794 },
    jsPDF: { unit: 'px', format: 'a4', orientation: 'portrait' }
  };

  html2pdf().set(opt).from(invoiceEl).save()
    .then(() => {
      // Reset style so it looks normal in web preview
      invoiceEl.style.width = '';
      invoiceEl.style.margin = '';
    });
  //const opt = {
    //margin:       10,
    //filename:     (document.getElementById('invoiceNo').value || 'Invoice') + '.pdf',
    //image:        { type: 'jpeg', quality: 0.98 },
    //html2canvas:  { scale: 2 },
    //jsPDF:        { unit: 'pt', format: 'a4', orientation: 'portrait' }
  //};
  //html2pdf().set(opt).from(invoiceEl).save();
});*/

// --- Print only invoice with exact stylesheet ---
document.getElementById('printInvoice').addEventListener('click', () => {
  const invoiceHTML = document.getElementById('invoiceContent').outerHTML;
  const printWindow = window.open('', '_blank');
  printWindow.document.write(`
    <html>
    <head>
      <title>Invoice Print</title>
      <link rel="stylesheet" href="style.css">
      <meta name="viewport" content="width=device-width,initial-scale=1">
    </head>
    <body>
      ${invoiceHTML}
    </body>
    </html>
  `);
  printWindow.document.close();
  printWindow.focus();
  setTimeout(()=>{ printWindow.print(); }, 500);
});

//Save as pdf
document.getElementById('savePDF').addEventListener('click', () => {
    const originalInvoice = document.getElementById('invoiceContent');

    // Clone the invoice
    const invoiceClone = originalInvoice.cloneNode(true);

    // Apply fixed A4 styling to the clone
    invoiceClone.style.width = "794px";
    invoiceClone.style.minHeight = "1123px";
    invoiceClone.style.padding = "20px";
    invoiceClone.style.background = "white";
    invoiceClone.style.boxSizing = "border-box";
    invoiceClone.style.margin = "0 auto";

    // Hide action column in clone
    invoiceClone.querySelectorAll('.action-column').forEach(col => {
        col.style.display = 'none';
    });

    // Create a hidden container for the clone
    const hiddenWrapper = document.createElement('div');
    hiddenWrapper.style.position = 'fixed';
    hiddenWrapper.style.top = '0';
    hiddenWrapper.style.left = '0';
    hiddenWrapper.style.width = '0';
    hiddenWrapper.style.height = '0';
    hiddenWrapper.style.overflow = 'hidden';
    hiddenWrapper.appendChild(invoiceClone);
    document.body.appendChild(hiddenWrapper);

    // PDF options for exact A4 size
    const opt = {
        margin: 0,
        filename: (document.getElementById('invoiceNo').value || 'Invoice') + '.pdf',
        image: { type: 'jpeg', quality: 1 },
        html2canvas: {
            scale: 1,
            useCORS: true,
            scrollX: 0,
            scrollY: 0,
            windowWidth: 794,
            windowHeight: 1123
        },
        jsPDF: { unit: 'px', format: 'a4', orientation: 'portrait' }
    };

    html2pdf().set(opt).from(invoiceClone).save().then(() => {
        // Remove the clone after saving
        document.body.removeChild(hiddenWrapper);
    });
});



// --- Share (mobile) ---
document.getElementById('shareInvoice').addEventListener('click', () => {
  const invoiceEl = document.getElementById('invoiceContent');
  html2pdf().from(invoiceEl).outputPdf('blob').then(function(pdfBlob){
    const file = new File([pdfBlob], (document.getElementById('invoiceNo').value || 'invoice') + '.pdf', { type: 'application/pdf' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ title: 'Invoice', text: 'Please find the invoice attached.', files: [file] }).catch(err=>console.error(err));
    } else {
      const url = URL.createObjectURL(pdfBlob);
      const a = document.createElement('a');
      a.href = url; a.download = (document.getElementById('invoiceNo').value || 'invoice') + '.pdf';
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
      alert('Sharing not supported on this device. The PDF has been downloaded instead.');
    }
  });
});

// --- Pinch zoom & swipe preview ---
let scale = 1;
const container = document.getElementById('invoiceContainer');
const previewSection = document.getElementById('previewSection');

function applyScale(s){
  scale = Math.min(Math.max(s, 0.5), 2);
  container.style.transform = `scale(${scale})`;
}

// Buttons
document.getElementById('zoomIn').addEventListener('click', ()=> applyScale(scale + 0.1));
document.getElementById('zoomOut').addEventListener('click', ()=> applyScale(scale - 0.1));
document.getElementById('resetZoom').addEventListener('click', ()=> applyScale(1));

// Wheel zoom with Ctrl (desktop)
previewSection.addEventListener('wheel', function(e){
  if (e.ctrlKey){
    e.preventDefault();
    applyScale(scale - e.deltaY * 0.001);
  }
}, { passive:false });

// Touch pinch zoom
let startDistance = 0;
let baseScale = 1;

previewSection.addEventListener('touchstart', function(e){
  if (e.touches.length === 2){
    startDistance = getDistance(e.touches[0], e.touches[1]);
    baseScale = scale;
  }
}, { passive:true });

previewSection.addEventListener('touchmove', function(e){
  if (e.touches.length === 2){
    e.preventDefault();
    const newDistance = getDistance(e.touches[0], e.touches[1]);
    const pinch = newDistance / startDistance;
    applyScale(baseScale * pinch);
  }
}, { passive:false });

previewSection.addEventListener('touchend', function(e){
  if (e.touches.length < 2){
    baseScale = scale;
  }
}, { passive:true });

function getDistance(t1, t2){
  const dx = t1.clientX - t2.clientX;
  const dy = t1.clientY - t2.clientY;
  return Math.sqrt(dx*dx + dy*dy);
}
