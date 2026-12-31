import { Calendar, momentLocalizer } from 'react-big-calendar';
import moment from 'moment';
import { eventStyleGetter } from './calendarUtils';
import { useIsMobile } from '@/hooks/use-mobile';
import type { DeliveryEvent } from '@/types/erp';
import 'react-big-calendar/lib/css/react-big-calendar.css';

const localizer = momentLocalizer(moment);

interface DeliveryCalendarViewProps {
  events: DeliveryEvent[];
  onSelectEvent: (event: DeliveryEvent) => void;
}

export default function DeliveryCalendarView({ events, onSelectEvent }: DeliveryCalendarViewProps) {
  const isMobile = useIsMobile();

  return (
    <div className="h-[calc(100vh-280px)] min-h-[500px] bg-card rounded-lg p-2 sm:p-4 border border-border">
      <Calendar
        key={isMobile ? 'mobile' : 'desktop'}
        localizer={localizer}
        events={events}
        startAccessor="start"
        endAccessor="end"
        style={{ height: '100%' }}
        eventPropGetter={eventStyleGetter}
        onSelectEvent={onSelectEvent}
        views={['month', 'week', 'day', 'agenda']}
        defaultView={isMobile ? 'agenda' : 'month'}
        popup
        className="delivery-calendar"
      />
    </div>
  );
}
