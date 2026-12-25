import type { Envelope, EnvelopeValue } from '@benchside/mail';
import { HowChecked } from './HowChecked.tsx';
import { SourceLinks } from './SourceLinks.tsx';

/** The SMTP values SPF uses, each with where it came from (REQ-MAIL-009, ENV-15). */
export function DeliveryDetails({ envelope }: { envelope: Envelope }) {
  return (
    <section aria-label="Delivery details" class="card" id="delivery">
      <h2>Delivery details</h2>
      <dl>
        <Row label="Client IP" value={envelope.clientIp} />
        <Row label="HELO" value={envelope.helo} />
        <Row label="MAIL FROM" value={envelope.mailFrom} />
      </dl>
      <HowChecked method="delivery" />
    </section>
  );
}

function Row({ label, value }: { label: string; value: EnvelopeValue | undefined }) {
  return (
    <>
      <dt>{label}</dt>
      <dd>
        {value === undefined ? (
          'Not found'
        ) : (
          <>
            {value.value ? <code>{value.value}</code> : '<> (null reverse-path)'}{' '}
            {value.source === 'user' ? (
              'Entered by you'
            ) : (
              <>
                <SourceLinks field={value.source.field} />{' '}
                <span class="note">({value.source.rule})</span>
              </>
            )}
          </>
        )}
      </dd>
    </>
  );
}
