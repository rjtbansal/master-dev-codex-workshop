import {
  ArrowDownRight,
  ArrowUpRight,
  LocateFixed,
  TrendingUp,
} from "lucide-react";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  getMomentumData,
  periodDays,
  type Period,
  type Region,
  type UserCity,
} from "@/data/insights";
import { compactNumber } from "@/lib/utils";

const momentumConfig = {
  active: { label: "This period", color: "var(--primary)" },
  previous: { label: "Previous period", color: "var(--chart-3)" },
} satisfies ChartConfig;

const formatChange = new Intl.NumberFormat("en", {
  signDisplay: "exceptZero",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const smallestVisibleChange = 0.005;

export function AudienceMomentum({
  cities,
  region,
  period,
  selectedCountry,
  onCountryChange,
}: {
  cities: UserCity[];
  region: Region;
  period: Period;
  selectedCountry: string | null;
  onCountryChange: (country: string | null) => void;
}) {
  const { countries, trend } = getMomentumData(period, cities, selectedCountry);
  const fastest = countries.reduce<(typeof countries)[number] | undefined>(
    (leader, country) => (!leader || country.growth > leader.growth ? country : leader),
    undefined,
  );
  const movers = countries.sort((a, b) => b.momentum - a.momentum);
  const groups = [
    {
      title: "Gaining momentum",
      countries: movers
        .filter((country) => country.momentum >= smallestVisibleChange)
        .slice(0, 2),
      tone: "gaining",
      Icon: ArrowUpRight,
      empty: "No countries speeding up.",
    },
    {
      title: "Losing momentum",
      countries: movers
        .filter((country) => country.momentum <= -smallestVisibleChange)
        .slice(-2)
        .reverse(),
      tone: "losing",
      Icon: ArrowDownRight,
      empty: "No countries slowing down.",
    },
  ];
  const chartScope = selectedCountry ?? region;
  const chartTitle =
    chartScope === "Everywhere" ? "Active users worldwide" : `Active users · ${chartScope}`;

  return (
    <Card
      id="audience-momentum"
      className="analytics-card momentum-card"
      aria-labelledby="momentum-title"
    >
      <CardHeader className="analytics-header">
        <div>
          <CardTitle id="momentum-title">Audience momentum</CardTitle>
          <CardDescription>
            Estimated activity growth over the last {periodDays[period]} days.
          </CardDescription>
        </div>
        <TrendingUp className="section-icon" aria-hidden="true" />
      </CardHeader>
      {fastest ? (
        <CardContent className="momentum-content">
          <div className="momentum-overview">
            <h3>Fastest-growing country</h3>
            <Button
              type="button"
              variant="ghost"
              className="momentum-country momentum-leader"
              aria-controls="audience-globe"
              aria-pressed={selectedCountry === fastest.country}
              onClick={() => onCountryChange(fastest.country)}
            >
              <span className="table-country">
                <span aria-hidden="true">{fastest.flag}</span>
                {fastest.country}
              </span>
              <span className="momentum-gaining">{fastest.growth.toFixed(1)}%</span>
            </Button>
            <div className="momentum-chart-heading">
              <h3>{chartTitle}</h3>
              {selectedCountry && (
                <div className="momentum-chart-actions">
                  <Button asChild variant="ghost" size="sm">
                    <a href="#audience-globe">
                      <LocateFixed aria-hidden="true" /> View on globe
                    </a>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label="Clear country selection"
                    onClick={() => onCountryChange(null)}
                  >
                    Clear
                  </Button>
                </div>
              )}
            </div>
            <ChartContainer
              config={momentumConfig}
              className="momentum-chart"
              role="group"
              aria-label={chartTitle}
            >
              <LineChart
                accessibilityLayer
                data={trend}
                margin={{ top: 8, right: 20, left: 0, bottom: 0 }}
              >
                <CartesianGrid vertical={false} strokeDasharray="3 7" />
                <XAxis
                  dataKey="date"
                  ticks={[trend[0].date, trend[trend.length - 1].date]}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={["dataMin", "dataMax"]}
                  tickCount={4}
                  width={43}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(value: number) => compactNumber(value)}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Line
                  dataKey="previous"
                  type="monotone"
                  stroke="var(--color-previous)"
                  strokeDasharray="4 3"
                  strokeWidth={1.5}
                  dot={false}
                  isAnimationActive={false}
                />
                <Line
                  dataKey="active"
                  type="monotone"
                  stroke="var(--color-active)"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ChartContainer>
            <div className="chart-legend">
              <span>
                <i className="legend-current" /> This period
              </span>
              <span>
                <i className="legend-previous" /> Previous period
              </span>
            </div>
          </div>
          <div className="momentum-movers">
            <p className="chart-comparison">Change in growth rate vs. the previous period</p>
            <div className="momentum-groups">
              {groups.map(({ title, countries, tone, Icon, empty }) => (
                <div key={title}>
                  <h3 className="momentum-group-title">
                    <Icon aria-hidden="true" className={`momentum-${tone}`} />
                    {title}
                  </h3>
                  {countries.length > 0 ? (
                    <ul>
                      {countries.map((country) => (
                        <li key={country.country}>
                          <Button
                            type="button"
                            variant="ghost"
                            className="momentum-country"
                            aria-controls="audience-globe"
                            aria-pressed={selectedCountry === country.country}
                            onClick={() => onCountryChange(country.country)}
                          >
                            <span className="table-country">
                              <span aria-hidden="true">{country.flag}</span>
                              {country.country}
                            </span>
                            <span className={`momentum-change momentum-${tone}`}>
                              {formatChange.format(country.momentum)}
                              <span aria-hidden="true"> pp</span>
                              <span className="sr-only"> percentage points</span>
                            </span>
                          </Button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="chart-comparison">{empty}</p>
                  )}
                </div>
              ))}
            </div>
            <p className="chart-comparison">Select a country to highlight it on the globe.</p>
          </div>
        </CardContent>
      ) : (
        <CardContent className="momentum-content">
          <p className="chart-comparison">No country data for this region.</p>
        </CardContent>
      )}
    </Card>
  );
}
