// Court-ready chain-of-custody PDF, generated entirely in the browser.
import { jsPDF } from 'jspdf'
import QRCode from 'qrcode'
import { DEPLOYMENT, displayName } from './chain'
import { describeEvent, fmtTime } from './history'

export async function generateCustodyReport({ evidence, caseInfo, timeline }) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const W = doc.internal.pageSize.getWidth()
  const H = doc.internal.pageSize.getHeight()
  const M = 48
  let y = M

  const line = (text, size = 10, style = 'normal', color = [30, 41, 59]) => {
    doc.setFont('helvetica', style)
    doc.setFontSize(size)
    doc.setTextColor(...color)
    for (const l of doc.splitTextToSize(text, W - 2 * M - 120)) {
      if (y > H - M) { doc.addPage(); y = M }
      doc.text(l, M, y)
      y += size * 1.45
    }
  }

  // Header band
  doc.setFillColor(15, 23, 42)
  doc.rect(0, 0, W, 86, 'F')
  doc.setTextColor(190, 242, 100)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(20)
  doc.text('EvidenceChain', M, 42)
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(11)
  doc.setFont('helvetica', 'normal')
  doc.text('Chain-of-Custody & Integrity Report', M, 62)
  y = 120

  // QR code linking to the public verify page for this evidence
  const verifyUrl = `${window.location.origin}/verify?id=${evidence.id}`
  const qr = await QRCode.toDataURL(verifyUrl, { margin: 1, width: 220 })
  doc.addImage(qr, 'PNG', W - M - 100, 104, 100, 100)
  doc.setFontSize(7)
  doc.setTextColor(100, 116, 139)
  doc.text('Scan to verify', W - M - 76, 212)

  line(`Case ${evidence.caseId}: ${caseInfo?.title ?? ''}`, 14, 'bold')
  line(`Evidence #${evidence.id}: ${evidence.fileName}`, 12, 'bold')
  if (evidence.description) line(evidence.description)
  y += 6
  line('SHA-256 fingerprint (stored on-chain)', 9, 'bold', [100, 116, 139])
  line(evidence.hash, 9, 'normal')
  line(`Registered: ${fmtTime(evidence.registeredAt)} by ${await displayName(evidence.registeredBy)}`)
  line(`Current custodian: ${await displayName(evidence.currentHolder)}`)
  if (evidence.parentId) line(`Derived from evidence #${evidence.parentId}`)

  y += 10
  line('Custody & verification timeline', 13, 'bold')
  y += 2
  timeline.forEach((it, i) => {
    const isTamper = it.type === 'tamper'
    line(`${i + 1}. ${fmtTime(it.ts)}`, 9, 'bold', isTamper ? [185, 28, 28] : [30, 41, 59])
    line(`   ${describeEvent(it)}`, 9, 'normal', isTamper ? [185, 28, 28] : [30, 41, 59])
    line(`   tx ${it.tx}`, 7, 'normal', [100, 116, 139])
  })

  y += 10
  line('Blockchain anchor', 11, 'bold')
  line(`Contract ${DEPLOYMENT.address} on chain ID ${DEPLOYMENT.chainId}`, 9)
  line('Anyone can independently recompute the file\'s SHA-256 and compare it with the on-chain record.', 9)

  doc.setFontSize(8)
  doc.setTextColor(148, 163, 184)
  doc.text(`Generated ${new Date().toLocaleString()} · HACKDAY 2.0 prototype · synthetic data only`, M, H - 24)

  doc.save(`custody-report_${evidence.caseId}_E${evidence.id}.pdf`)
}
