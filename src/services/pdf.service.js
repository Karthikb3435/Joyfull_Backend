const PDFDocument = require('pdfkit');

function generateBookingVoucherPdf(booking, pkg, settings) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 48, size: 'A4' });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const companyName = settings?.companyName || 'JOYFULL HITECH TRAVELS';
    const phone = settings?.phoneDisplay || '+91 96763 17919';
    const email = settings?.email || 'hitechtravelagency@yahoo.com';

    doc.rect(0, 0, doc.page.width, 92).fill('#151515');
    doc.fillColor('#d4af37').fontSize(10).text('DREAM - PLAN - TRAVEL', 48, 22);
    doc.fillColor('#f5f2eb').fontSize(20).text(companyName, 48, 38);
    doc.fillColor('#b8b2a6').fontSize(9).text(`${phone}  |  ${email}`, 48, 66);

    doc.fillColor('#111111').fontSize(16).text('BOOKING CONFIRMATION VOUCHER', 48, 118);
    doc.moveTo(48, 142).lineTo(547, 142).strokeColor('#d4af37').stroke();

    doc.fontSize(11).fillColor('#333333');
    let y = 160;
    const addRow = (label, value) => {
      doc.font('Helvetica-Bold').text(label, 48, y, { width: 170 });
      doc.font('Helvetica').text(String(value || '-'), 225, y, { width: 320 });
      y += 22;
    };

    addRow('Booking Reference:', booking.bookingReference);
    addRow('Package:', `${booking.priceSnapshot.packageTitle} (${booking.priceSnapshot.packageCode})`);
    addRow('Duration:', `${booking.priceSnapshot.durationDays} Days / ${booking.priceSnapshot.durationNights} Nights`);
    addRow('Travel Date:', new Date(booking.travelDate).toDateString());
    addRow('Lead Traveller:', booking.customerDetails.fullName);
    addRow('Contact:', `${booking.customerDetails.phone} | ${booking.customerDetails.email}`);
    addRow('Travellers:', `${booking.travellers.adults} Adult(s), ${booking.travellers.children} Child(ren), ${booking.travellers.infants} Infant(s)`);
    addRow('Booking Status:', booking.bookingStatus);
    addRow('Payment Status:', booking.paymentStatus);

    y += 10;
    doc.moveTo(48, y).lineTo(547, y).strokeColor('#cccccc').stroke();
    y += 14;
    doc.font('Helvetica-Bold').fontSize(12).text('Price Breakdown', 48, y);
    y += 20;
    doc.fontSize(11);
    addRow('Subtotal:', `INR ${Number(booking.subtotal).toLocaleString('en-IN')}`);
    addRow('Discount:', `- INR ${Number(booking.discount).toLocaleString('en-IN')}`);
    addRow(`Taxes (${booking.priceSnapshot.taxRatePercent}%):`, `INR ${Number(booking.taxes).toLocaleString('en-IN')}`);
    addRow('Total Payable:', `INR ${Number(booking.totalAmount).toLocaleString('en-IN')}`);

    if (booking.specialRequirements) {
      y += 8;
      doc.font('Helvetica-Bold').text('Special Requirements:', 48, y);
      y += 16;
      doc.font('Helvetica').text(booking.specialRequirements, 48, y, { width: 495 });
    }

    if (pkg?.cancellationPolicy) {
      doc.fontSize(9).fillColor('#555555').text(`Cancellation Policy: ${pkg.cancellationPolicy}`, 48, 730, { width: 495 });
    }

    doc.end();
  });
}

function generatePackageItineraryPdf(pkg, settings) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 48, size: 'A4' });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const companyName = settings?.companyName || 'JOYFULL HITECH TRAVELS';
    doc.rect(0, 0, doc.page.width, 82).fill('#151515');
    doc.fillColor('#d4af37').fontSize(9).text('DREAM - PLAN - TRAVEL', 48, 20);
    doc.fillColor('#f5f2eb').fontSize(18).text(companyName, 48, 35);

    doc.fillColor('#111111').fontSize(16).text(pkg.title, 48, 102);
    doc.fontSize(10).fillColor('#555555').text(
      `Code: ${pkg.packageCode}  |  Duration: ${pkg.durationDays}D / ${pkg.durationNights}N  |  Starting INR ${Number(pkg.discountedPrice || pkg.price).toLocaleString('en-IN')}`,
      48,
      126
    );
    doc.moveTo(48, 146).lineTo(547, 146).strokeColor('#d4af37').stroke();

    doc.moveDown(2);
    doc.fillColor('#222222').fontSize(11).font('Helvetica').text(pkg.description || '', { width: 495 });

    if (pkg.itinerary && pkg.itinerary.length > 0) {
      doc.moveDown(1.2);
      doc.font('Helvetica-Bold').fontSize(13).text('Day-Wise Itinerary');
      doc.moveDown(0.5);
      for (const day of pkg.itinerary) {
        doc.font('Helvetica-Bold').fontSize(11).text(`Day ${day.dayNumber}: ${day.title}`);
        doc.font('Helvetica').fontSize(10).fillColor('#333333').text(day.description, { width: 495 });
        if (day.meals || day.stay) {
          doc.fontSize(9).fillColor('#666666').text(`Meals: ${day.meals || '-'}  |  Stay: ${day.stay || '-'}`);
        }
        doc.moveDown(0.7);
      }
    }

    if (pkg.inclusions?.length) {
      doc.moveDown(0.6);
      doc.font('Helvetica-Bold').fontSize(12).fillColor('#111111').text('Inclusions');
      doc.font('Helvetica').fontSize(10);
      pkg.inclusions.forEach((item) => doc.text(`• ${item}`, { width: 495 }));
    }

    if (pkg.exclusions?.length) {
      doc.moveDown(0.6);
      doc.font('Helvetica-Bold').fontSize(12).fillColor('#111111').text('Exclusions');
      doc.font('Helvetica').fontSize(10);
      pkg.exclusions.forEach((item) => doc.text(`• ${item}`, { width: 495 }));
    }

    doc.end();
  });
}

module.exports = { generateBookingVoucherPdf, generatePackageItineraryPdf };
