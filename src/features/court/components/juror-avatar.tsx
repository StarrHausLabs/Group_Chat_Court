import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';
import { View } from 'react-native';

import { AvatarPalette as P, Court } from '@/constants/theme';
import type { AvatarParts } from '@/features/court/types/avatar';
import { pick } from '@/features/court/utils/avatar';

interface Props {
  parts: AvatarParts;
  size: number;
  testID?: string;
  label?: string;
}

const INK = P.ink;

/** A juror drawn from original parts. Never a photo. */
export function JurorAvatar({ parts, size, testID, label }: Props) {
  const skin = P.skin[pick(parts, 'skin')];
  const hairInk = P.hair[pick(parts, 'hairColor')];
  const cloth = P.outfit[pick(parts, 'outfitColor')];
  const hair = pick(parts, 'hair');
  const outfit = pick(parts, 'outfit');

  return (
    <View
      testID={testID}
      accessible={Boolean(label)}
      accessibilityRole={label ? 'image' : undefined}
      accessibilityLabel={label}
      className="overflow-hidden rounded-full"
      style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Rect x={0} y={0} width={100} height={100} fill={P.background[pick(parts, 'background')]} />
        <HairBack style={hair} color={hairInk} />
        <Rect x={43} y={60} width={14} height={18} rx={4} fill={skin} />
        <Outfit style={outfit} color={cloth} />
        <Circle cx={28} cy={49} r={5} fill={skin} />
        <Circle cx={72} cy={49} r={5} fill={skin} />
        <Ellipse cx={50} cy={46} rx={22} ry={25} fill={skin} />
        <Face style={pick(parts, 'face')} />
        <Extra style={pick(parts, 'accessory')} under />
        <HairFront style={hair} color={hairInk} />
        <Glasses style={pick(parts, 'glasses')} />
        <Extra style={pick(parts, 'accessory')} />
      </Svg>
    </View>
  );
}

function HairBack({ style, color }: { style: number; color: string }) {
  if (style === 4) return <Path d="M25 46 Q23 15 50 15 Q77 15 75 46 L77 76 Q66 72 64 60 L36 60 Q34 72 23 76 Z" fill={color} />;
  if (style === 5) return <Circle cx={50} cy={15} r={10} fill={color} />;
  if (style === 7) return <Circle cx={50} cy={40} r={33} fill={color} />;
  return null;
}

function HairFront({ style, color }: { style: number; color: string }) {
  if (style === 0) return null;
  if (style === 2) return <Path d="M27 47 Q25 17 52 17 Q75 19 73 44 Q70 30 60 27 Q44 34 27 47 Z" fill={color} />;
  if (style === 3 || style === 7) {
    const curls = [
      [29, 37],
      [35, 26],
      [45, 20],
      [56, 20],
      [65, 26],
      [71, 37],
    ];
    return (
      <G>
        {curls.map(([x, y]) => (
          <Circle key={`${x}-${y}`} cx={x} cy={y} r={8.5} fill={color} />
        ))}
      </G>
    );
  }
  if (style === 6) {
    return <Path d="M28 43 L29 24 L37 30 L40 15 L48 26 L54 12 L59 26 L67 17 L67 30 L74 25 L72 43 Q64 30 50 30 Q36 30 28 43 Z" fill={color} />;
  }
  return <Path d="M27 45 Q27 17 50 17 Q73 17 73 45 Q67 29 50 28 Q33 29 27 45 Z" fill={color} />;
}

function Outfit({ style, color }: { style: number; color: string }) {
  const body = <Path d="M12 100 Q16 76 50 73 Q84 76 88 100 Z" fill={color} />;
  if (style === 0) {
    return (
      <G>
        {body}
        <Path d="M42 74 L50 88 L58 74 Z" fill={Court.white} />
        <Path d="M45 75 L50 84 L55 75" stroke={INK} strokeOpacity={0.25} strokeWidth={1} fill="none" />
      </G>
    );
  }
  if (style === 1) {
    return (
      <G>
        <Path d="M30 80 Q30 66 50 66 Q70 66 70 80 Q60 75 50 75 Q40 75 30 80 Z" fill={color} />
        {body}
        <Path d="M36 78 Q50 72 64 78" stroke={INK} strokeOpacity={0.3} strokeWidth={2} fill="none" />
        <Line x1={45} y1={79} x2={45} y2={90} stroke={Court.white} strokeWidth={1.5} />
        <Line x1={55} y1={79} x2={55} y2={90} stroke={Court.white} strokeWidth={1.5} />
      </G>
    );
  }
  if (style === 3) {
    return (
      <G>
        {body}
        <Path d="M41 74 L50 92 L59 74 Z" fill={Court.white} />
        <Path d="M48 78 L52 78 L53 92 L50 96 L47 92 Z" fill={Court.gold} />
        <Path d="M41 74 L50 92 L36 82 Z M59 74 L50 92 L64 82 Z" fill={INK} fillOpacity={0.25} />
      </G>
    );
  }
  if (style === 4) {
    return (
      <G>
        {body}
        <Rect x={41} y={64} width={18} height={14} rx={5} fill={color} />
        <Line x1={42} y1={69} x2={58} y2={69} stroke={INK} strokeOpacity={0.2} strokeWidth={1} />
        <Line x1={42} y1={73} x2={58} y2={73} stroke={INK} strokeOpacity={0.2} strokeWidth={1} />
      </G>
    );
  }
  return (
    <G>
      {body}
      <Path d="M42 74 Q50 82 58 74" stroke={INK} strokeOpacity={0.3} strokeWidth={2} fill="none" />
    </G>
  );
}

function Face({ style }: { style: number }) {
  const line = { stroke: INK, strokeWidth: 2.2, strokeLinecap: 'round' as const, fill: 'none' };
  const dots = (
    <G>
      <Circle cx={41} cy={46} r={2.6} fill={INK} />
      <Circle cx={59} cy={46} r={2.6} fill={INK} />
    </G>
  );
  if (style === 1) {
    return (
      <G>
        {dots}
        <Path d="M41 55 Q50 67 59 55 Z" fill={Court.white} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      </G>
    );
  }
  if (style === 2) {
    return (
      <G>
        {dots}
        <Path d="M35 39 L45 40" {...line} />
        <Path d="M55 38 Q60 35 65 38" {...line} />
        <Path d="M44 59 Q52 61 58 55" {...line} />
      </G>
    );
  }
  if (style === 3) {
    return (
      <G>
        <Circle cx={41} cy={46} r={4.5} fill={Court.white} stroke={INK} strokeWidth={1.5} />
        <Circle cx={59} cy={46} r={4.5} fill={Court.white} stroke={INK} strokeWidth={1.5} />
        <Circle cx={41} cy={46} r={2} fill={INK} />
        <Circle cx={59} cy={46} r={2} fill={INK} />
        <Path d="M36 37 Q41 33 46 37 M54 37 Q59 33 64 37" {...line} />
        <Ellipse cx={50} cy={59} rx={3.5} ry={4.5} fill={INK} />
      </G>
    );
  }
  if (style === 4) {
    return (
      <G>
        <Path d="M36 46 L46 46 M54 46 L64 46" {...line} />
        <Circle cx={41} cy={47.5} r={1.8} fill={INK} />
        <Circle cx={59} cy={47.5} r={1.8} fill={INK} />
        <Path d="M44 58 L56 58" {...line} />
      </G>
    );
  }
  if (style === 5) {
    return (
      <G>
        <Circle cx={41} cy={46} r={2.6} fill={INK} />
        <Path d="M55 47 Q59 43 63 47" {...line} />
        <Path d="M43 56 Q50 63 57 56" {...line} />
      </G>
    );
  }
  return (
    <G>
      {dots}
      <Path d="M43 56 Q50 62 57 56" {...line} />
    </G>
  );
}

function Glasses({ style }: { style: number }) {
  const frame = { stroke: INK, strokeWidth: 1.8, fill: 'none' };
  if (style === 1) {
    return (
      <G>
        <Circle cx={41} cy={46} r={7} {...frame} />
        <Circle cx={59} cy={46} r={7} {...frame} />
        <Path d="M48 46 Q50 44 52 46" {...frame} />
      </G>
    );
  }
  if (style === 2) {
    return (
      <G>
        <Rect x={33} y={40} width={15} height={11} rx={2} {...frame} />
        <Rect x={52} y={40} width={15} height={11} rx={2} {...frame} />
        <Line x1={48} y1={45} x2={52} y2={45} {...frame} />
      </G>
    );
  }
  if (style === 3) {
    return (
      <G>
        <Rect x={32} y={40} width={16} height={10} rx={4} fill={P.lens} />
        <Rect x={52} y={40} width={16} height={10} rx={4} fill={P.lens} />
        <Line x1={48} y1={44} x2={52} y2={44} stroke={P.lens} strokeWidth={2} />
        <Line x1={35} y1={43} x2={39} y2={42} stroke={Court.white} strokeOpacity={0.5} strokeWidth={1.2} />
      </G>
    );
  }
  if (style === 4) {
    return (
      <G>
        <Circle cx={59} cy={46} r={7} stroke={Court.gold} strokeWidth={2} fill="none" />
        <Path d="M64 51 Q70 60 66 70" stroke={Court.gold} strokeWidth={1} fill="none" />
      </G>
    );
  }
  return null;
}

/** Earrings, freckles and blush sit under the hair; headphones and the flower sit on top. */
function Extra({ style, under }: { style: number; under?: boolean }) {
  if (under) {
    if (style === 1) {
      return (
        <G>
          <Circle cx={27} cy={56} r={2.5} fill={Court.gold} />
          <Circle cx={73} cy={56} r={2.5} fill={Court.gold} />
        </G>
      );
    }
    if (style === 2) {
      const spots = [
        [36, 53],
        [39, 55],
        [35, 56],
        [61, 55],
        [64, 53],
        [65, 56],
      ];
      return (
        <G>
          {spots.map(([x, y]) => (
            <Circle key={`${x}-${y}`} cx={x} cy={y} r={0.9} fill={INK} fillOpacity={0.45} />
          ))}
        </G>
      );
    }
    if (style === 5) {
      return (
        <G>
          <Ellipse cx={36} cy={54} rx={5} ry={3} fill={P.blush} />
          <Ellipse cx={64} cy={54} rx={5} ry={3} fill={P.blush} />
        </G>
      );
    }
    return null;
  }
  if (style === 3) {
    return (
      <G>
        <Path d="M25 48 Q23 11 50 11 Q77 11 75 48" stroke={Court.violetMid} strokeWidth={4} fill="none" />
        <Rect x={20} y={41} width={9} height={16} rx={4} fill={Court.violet} />
        <Rect x={71} y={41} width={9} height={16} rx={4} fill={Court.violet} />
      </G>
    );
  }
  if (style === 4) {
    const petals = [0, 72, 144, 216, 288];
    return (
      <G>
        {petals.map((a) => (
          <Circle key={a} cx={68 + 4.5 * Math.cos((a * Math.PI) / 180)} cy={24 + 4.5 * Math.sin((a * Math.PI) / 180)} r={3.6} fill={Court.white} />
        ))}
        <Circle cx={68} cy={24} r={2.6} fill={Court.gold} />
      </G>
    );
  }
  return null;
}
