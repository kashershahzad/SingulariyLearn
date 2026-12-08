import {StyleSheet, TouchableOpacity, View} from 'react-native';
import React, {useEffect, useMemo, useState} from 'react';
import {useTranslation} from 'react-i18next';

import CustomText from '../../../components/CustomText';
import fonts from '../../../assets/fonts';
import {useTheme, useThemedStyles} from '../../../theme/useTheme';

const CHART_HEIGHT = 132;
const BAR_WIDTH = 40;

const EMPTY_WEEK = [
  {label: 'MON', value: 0},
  {label: 'TUE', value: 0},
  {label: 'WED', value: 0},
  {label: 'THU', value: 0},
  {label: 'FRI', value: 0},
  {label: 'SAT', value: 0},
  {label: 'SUN', value: 0},
];

const getDefaultActiveLabel = (chartData, highlightLabel) => {
  if (highlightLabel) {
    return highlightLabel;
  }
  const peak = Math.max(...chartData.map(item => Number(item.value) || 0));
  const peakItem = chartData.find(
    item => Number(item.value) === peak && peak > 0,
  );
  return peakItem?.label ?? chartData[0]?.label;
};

const WeeklyActivityChart = ({
  title,
  periodLabel,
  data = [],
  highlightLabel,
}) => {
  const {t} = useTranslation();
  const {colors} = useTheme();
  const resolvedTitle = title || t('screens.stats.weeklyActivity');
  const resolvedPeriodLabel = periodLabel || t('screens.stats.thisWeek');
  const chartData = data.length ? data : EMPTY_WEEK;

  const styles = useThemedStyles(c =>
    StyleSheet.create({
      card: {
        backgroundColor: c.card,
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
        borderColor: c.border,
      },
      headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 20,
      },
      periodPill: {
        backgroundColor: c.accentBg,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 100,
      },
      chartRow: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'center',
        alignSelf: 'center',
      },
      barColumn: {
        width: BAR_WIDTH,
        alignItems: 'center',
      },
      barTrack: {
        height: CHART_HEIGHT,
        width: BAR_WIDTH,
        justifyContent: 'flex-end',
        alignItems: 'center',
      },
      bar: {
        width: BAR_WIDTH,
        borderTopLeftRadius: 8,
        borderTopRightRadius: 8,
      },
    }),
  );

  const maxValue = useMemo(() => {
    const peak = Math.max(...chartData.map(item => Number(item.value) || 0));
    return peak > 0 ? peak : 1;
  }, [chartData]);

  const [activeLabel, setActiveLabel] = useState(() =>
    getDefaultActiveLabel(chartData, highlightLabel),
  );

  useEffect(() => {
    setActiveLabel(getDefaultActiveLabel(chartData, highlightLabel));
  }, [chartData, highlightLabel]);

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <CustomText
          label={resolvedTitle}
          fontSize={18}
          fontFamily={fonts.jakartaBold}
          color={colors.textPrimary}
          lineHeight={24}
          removeTranslation
        />
        <View style={styles.periodPill}>
          <CustomText
            label={resolvedPeriodLabel}
            fontSize={11}
            fontFamily={fonts.jakartaSemiBold}
            color={colors.proBadgeText}
            lineHeight={16}
            removeTranslation
          />
        </View>
      </View>

      <View style={styles.chartRow}>
        {chartData.map(item => {
          const value = Number(item.value) || 0;
          const isActive = item.label === activeLabel;
          const barHeight =
            value > 0 ? (value / maxValue) * CHART_HEIGHT : 0;

          return (
            <TouchableOpacity
              key={item.label}
              style={styles.barColumn}
              activeOpacity={0.85}
              onPress={() => setActiveLabel(item.label)}>
              <View style={styles.barTrack}>
                {barHeight > 0 && (
                  <View
                    style={[
                      styles.bar,
                      {
                        height: barHeight,
                        backgroundColor: isActive
                          ? colors.accent
                          : colors.accentBg,
                      },
                    ]}
                  />
                )}
              </View>
              <CustomText
                label={item.label}
                fontSize={11}
                fontFamily={fonts.jakartaSemiBold}
                color={isActive ? colors.accent : colors.textMuted}
                lineHeight={16}
                marginTop={8}
                textAlign="center"
                removeTranslation
              />
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

export default WeeklyActivityChart;
