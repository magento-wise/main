# מסמך עיצוב - מערכת תחקור שיחות מכירה

## סקירה כללית

מערכת תחקור שיחות מכירה תהיה מבוססת על הארכיטקטורה הקיימת של האפליקציה עם React + TypeScript בחזית ו-Supabase בעורף. המערכת תכלול webhook לקבלת הקלטות, עיבוד אודיו מתקדם, ניתוח AI, וממשק משתמש מתקדם לצפייה בתוצאות.

## ארכיטקטורה

### רכיבי המערכת העיקריים

```mermaid
graph TB
    A[Webhook Endpoint] --> B[Audio Storage]
    B --> C[Audio Processing Pipeline]
    C --> D[Speech-to-Text Service]
    C --> E[Audio Analysis Service]
    D --> F[Text Analysis Service]
    E --> F
    F --> G[AI Analysis Engine]
    G --> H[Results Database]
    H --> I[Dashboard UI]
    H --> J[Reports Generator]
```

### שכבות המערכת

1. **שכבת קבלה (Ingestion Layer)**
   - Supabase Edge Function לקבלת webhooks
   - אימות וולידציה של קבצי אודיו
   - העלאה מאובטחת ל-Supabase Storage

2. **שכבת עיבוד (Processing Layer)**
   - Queue system לעיבוד אסינכרוני
   - שירותי STT (Speech-to-Text)
   - ניתוח אודיו מתקדם (טון, רגשות, קצב)

3. **שכבת ניתוח (Analysis Layer)**
   - מנוע AI לניתוח תוכן השיחות
   - זיהוי טכניקות מכירה
   - חישוב מטריקות וציונים

4. **שכבת נתונים (Data Layer)**
   - Supabase PostgreSQL לאחסון מובנה
   - טבלאות לשיחות, ניתוחים, משתמשים
   - אינדקסים לחיפוש מהיר

5. **שכבת ממשק (UI Layer)**
   - React components עם shadcn/ui
   - דשבורד אינטראקטיבי
   - דוחות וויזואליזציות

## רכיבים וממשקים

### 1. Webhook Handler
**מיקום:** `supabase/functions/sales-call-webhook/`

```typescript
interface WebhookPayload {
  callId: string;
  salesPersonId: string;
  audioUrl: string;
  metadata: {
    duration: number;
    timestamp: string;
    customerInfo?: any;
  };
}
```

### 2. Audio Processing Service
**מיקום:** `supabase/functions/process-sales-call/`

```typescript
interface AudioAnalysisResult {
  transcription: {
    text: string;
    speakers: SpeakerSegment[];
    timestamps: TimeStamp[];
  };
  audioFeatures: {
    toneAnalysis: ToneMetrics;
    emotionDetection: EmotionData[];
    speechRate: number;
    energyLevel: number[];
  };
}
```

### 3. AI Analysis Engine
**מיקום:** `supabase/functions/analyze-sales-call/`

```typescript
interface CallAnalysis {
  overallScore: number;
  salesTechniques: TechniqueUsage[];
  objectionHandling: ObjectionAnalysis[];
  recommendations: Recommendation[];
  customerSentiment: SentimentAnalysis;
}
```

### 4. Frontend Components
**מיקום:** `src/components/sales-analysis/`

- `CallsDashboard.tsx` - דשבורד ראשי
- `CallAnalysisView.tsx` - צפייה בניתוח שיחה
- `PerformanceMetrics.tsx` - מטריקות ביצועים
- `TeamComparison.tsx` - השוואת צוות
- `ReportsGenerator.tsx` - יצירת דוחות

## מודלי נתונים

### טבלת Calls
```sql
CREATE TABLE sales_calls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sales_person_id UUID REFERENCES auth.users(id),
  customer_info JSONB,
  audio_url TEXT NOT NULL,
  duration INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  status TEXT DEFAULT 'processing',
  metadata JSONB
);
```

### טבלת Call Analysis
```sql
CREATE TABLE call_analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  call_id UUID REFERENCES sales_calls(id),
  transcription TEXT,
  audio_features JSONB,
  overall_score INTEGER,
  sales_techniques JSONB,
  objection_handling JSONB,
  recommendations JSONB,
  customer_sentiment JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### טבלת Performance Metrics
```sql
CREATE TABLE performance_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sales_person_id UUID REFERENCES auth.users(id),
  period_start DATE,
  period_end DATE,
  average_score DECIMAL,
  total_calls INTEGER,
  success_rate DECIMAL,
  avg_call_duration INTEGER,
  top_techniques JSONB,
  improvement_areas JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

## טיפול בשגיאות

### שגיאות Webhook
- אימות פורמט קובץ
- בדיקת גודל קובץ מקסימלי
- טיפול בקבצים פגומים
- retry mechanism עם exponential backoff

### שגיאות עיבוד
- fallback למנועי STT חלופיים
- טיפול בכשלי ניתוח אודיו
- שמירת מצב חלקי בעת כשל
- התראות למנהלי מערכת

### שגיאות UI
- loading states מתקדמים
- error boundaries
- offline support בסיסי
- graceful degradation

## אסטרטגיית בדיקות

### Unit Tests
- פונקציות עיבוד אודיו
- אלגוריתמי ניתוח
- רכיבי UI בודדים
- utility functions

### Integration Tests
- זרימת webhook מלאה
- עיבוד אודיו end-to-end
- שמירה ושליפה מ-DB
- API endpoints

### E2E Tests
- העלאת קובץ דרך webhook
- צפייה בתוצאות בדשבורד
- יצירת דוחות
- ניהול משתמשים

### Performance Tests
- עיבוד קבצי אודיו גדולים
- עומס של מספר שיחות במקביל
- זמני תגובה של ממשק המשתמש
- אופטימיזציה של שאילתות DB

## שיקולי אבטחה

### הצפנת נתונים
- הצפנה בטרנזיט (HTTPS/TLS)
- הצפנה במנוחה (Supabase encryption)
- הצפנת קבצי אודיו רגישים
- מפתחות הצפנה נפרדים

### בקרת גישה
- אימות JWT דרך Supabase Auth
- הרשאות מבוססות תפקידים (RBAC)
- הגבלת גישה לנתוני שיחות
- audit logs מפורטים

### פרטיות נתונים
- מדיניות שמירת נתונים
- מחיקה אוטומטית של קבצים ישנים
- אנונימיזציה של נתונים רגישים
- תאימות ל-GDPR

## אופטימיזציה וביצועים

### עיבוד אסינכרוני
- Queue system עם Redis/Supabase Realtime
- עיבוד במקביל של מספר שיחות
- priority queues לשיחות דחופות
- monitoring ו-alerting

### קאשינג
- תוצאות ניתוח בזיכרון
- CDN לקבצי אודיו סטטיים
- query caching ברמת הדאטאבייס
- browser caching לממשק המשתמש

### סקלביליות
- horizontal scaling של edge functions
- database connection pooling
- load balancing
- auto-scaling בהתאם לעומס

## עיצוב ממשק המשתמש

### דשבורד ראשי
**Layout:** Grid layout עם 3 עמודות
- **עמודה שמאלית:** רשימת שיחות אחרונות עם סטטוס עיבוד
- **עמודה מרכזית:** מטריקות ביצועים עם גרפים אינטראקטיביים
- **עמודה ימנית:** התראות והמלצות מהירות

**רכיבים ויזואליים:**
- Cards עם shadows ו-hover effects
- Progress bars לסטטוס עיבוד
- Color coding: ירוק (מצוין), כתום (בינוני), אדום (דורש שיפור)
- Real-time updates עם animations עדינות

### עמוד ניתוח שיחה
**Layout:** Split view
- **חלק עליון:** Player אודיו עם waveform visualization
- **חלק תחתון:** Tabs לתוכן שונה

**Tabs:**
1. **תמלול:** טקסט עם highlighting של נקודות מעניינות
2. **ניתוח:** ציונים ומטריקות עם progress circles
3. **המלצות:** רשימה מסודרת עם אייקונים
4. **השוואה:** גרפים מול ממוצע הצוות

**אלמנטים אינטראקטיביים:**
- Clickable timestamps בתמלול
- Tooltips עם הסברים מפורטים
- Expandable sections להמלצות
- Export buttons לדוחות

### דף השוואת ביצועים
**Layout:** Dashboard עם widgets
- **Header:** KPI cards עם מספרים גדולים
- **Body:** טבלת דירוגים עם sorting
- **Footer:** גרפי מגמות לאורך זמן

**ויזואליזציות:**
- Bar charts לציונים
- Line graphs למגמות
- Heatmap לביצועים שבועיים
- Radar chart לטכניקות מכירה

### עיצוב רספונסיבי
- **Desktop:** Full dashboard עם כל הרכיבים
- **Tablet:** Collapsed sidebar, stacked cards
- **Mobile:** Single column, swipeable tabs

### נושא עיצוב (Design System)
**צבעים:**
- Primary: #2563eb (כחול מקצועי)
- Success: #16a34a (ירוק)
- Warning: #d97706 (כתום)
- Error: #dc2626 (אדום)
- Background: #f8fafc (אפור בהיר)

**טיפוגרפיה:**
- Headers: Inter Bold
- Body: Inter Regular
- Monospace: JetBrains Mono (לקוד/נתונים)

**Spacing:**
- Base unit: 4px
- Component padding: 16px
- Section margins: 24px

## חוויית משתמש (UX)

### זרימת עבודה עיקרית
1. **כניסה למערכת:** Dashboard עם סקירה מהירה
2. **בחירת שיחה:** Click על שיחה מהרשימה
3. **צפייה בניתוח:** Navigation בין tabs
4. **קבלת המלצות:** Focus על actionable insights
5. **מעקב התקדמות:** חזרה לדשבורד לעדכונים

### Micro-interactions
- Loading skeletons במקום spinners
- Smooth transitions בין עמודים
- Hover states על כל האלמנטים הקליקים
- Success animations לפעולות שהושלמו

### Accessibility
- Keyboard navigation מלא
- Screen reader support
- High contrast mode
- Font size controls

### Performance UX
- Lazy loading לתוכן כבד
- Optimistic updates
- Background sync
- Offline indicators

## מוניטורינג ולוגים

### מטריקות מערכת
- זמני עיבוד שיחות
- שיעור הצלחה של STT
- דיוק ניתוח AI
- זמני תגובה של UI

### התראות
- כשלי עיבוד
- עומס יתר במערכת
- שגיאות אבטחה
- ביצועים ירודים

### דשבורד ניטור
- real-time status
- היסטוריית ביצועים
- ניתוח מגמות
- capacity planning