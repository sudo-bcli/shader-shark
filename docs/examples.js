window.extraExamples = [
  {
    file: 'sunset.gdshader',
    title: '霓虹落日',
    code: `shader_type canvas_item;

uniform float speed : hint_range(0.0, 3.0, 0.01) = 0.85;
uniform float radius : hint_range(0.1, 0.35, 0.01) = 0.24;
uniform float density : hint_range(2.0, 12.0, 0.5) = 6.0;
uniform vec3 neon : source_color = vec3(1.0, 0.14, 0.63);

void fragment() {
    float t = TIME * speed;
    vec2 p = UV - vec2(0.5, 0.62);
    p.x *= SCREEN_PIXEL_SIZE.y / SCREEN_PIXEL_SIZE.x;

    // 条纹太阳和天边的霞光
    vec2 sun = (p + vec2(0.0, 0.19 + 0.015 * sin(t))) / radius;
    float d = length(sun);
    vec3 sky = vec3(0.06, 0.02, 0.18) + neon * exp(-4.5 * abs(p.y));
    sky += vec3(0.88, 0.24, 0.04) * exp(-1.7 * d);
    vec3 glow = mix(vec3(1.0, 0.95, 0.31), neon, smoothstep(-1.0, 0.6, sun.y));
    float band = max(sun.y + 0.28, 0.0);
    float slit = smoothstep(0.94, 1.0, fract(6.0 * band) + 0.54 * band);
    sky = mix(sky, glow, (1.0 - slit) * (1.0 - smoothstep(0.99, 1.01, d)));

    // 远山轮廓
    float ridge = 0.13 + 0.05 * sin(14.0 * p.x) + 0.025 * sin(42.0 * p.x);
    ridge += 0.009 * sin(115.0 * p.x + sin(61.0 * p.x));
    float h = p.y + ridge * smoothstep(0.0, 0.46, abs(p.x));
    sky = mix(sky, vec3(0.09, 0.036, 0.2), smoothstep(0.0, 0.005, h));

    // 用深度的倒数投影网格
    float z = 0.38 / max(p.y, 0.005);
    vec2 grid = vec2(p.x, 0.14) * z * density - vec2(0.0, t);
    vec2 edge = abs(fract(grid + 0.5) - 0.5) / max(fwidth(grid), vec2(0.001));
    float line = min(edge.x, edge.y);
    vec3 floor_color = vec3(0.035, 0.014, 0.14) + neon * 0.24 * exp(-6.0 * abs(p.x));
    floor_color += neon * (exp(-line) + 0.16 * exp(-0.23 * line)) * smoothstep(0.0, 0.12, p.y);
    vec3 color = mix(sky, floor_color, step(0.0, p.y)) + neon * exp(-70.0 * abs(p.y));
    COLOR = vec4(color, 1.0);
}`
  },
  {
    file: 'caustics.gdshader',
    title: '水下光斑',
    code: `shader_type canvas_item;

uniform float scale : hint_range(2.0, 14.0, 0.1) = 6.0;
uniform float speed : hint_range(0.0, 3.0, 0.01) = 0.8;
uniform float focus : hint_range(4.0, 45.0, 0.5) = 19.0;
uniform vec3 shallow : source_color = vec3(0.09, 0.88, 0.84);

// 找出相邻波纹与当前点的最近、次近距离
float ripples(vec2 p, float t) {
    vec2 closest = vec2(8.0);
    for (int y = -1; y <= 1; y++) {
        for (int x = -1; x <= 1; x++) {
            vec2 tile = vec2(float(x), float(y));
            vec2 id = floor(p) + tile;
            vec2 phase = mat2(vec2(13.7, 67.1), vec2(89.5, 29.7)) * id;
            vec2 wave = 0.5 + 0.37 * sin(t + 5.0 * sin(phase));
            float r = length(tile + wave - fract(p));
            closest.y = min(closest.y, max(r, closest.x));
            closest.x = min(closest.x, r);
        }
    }
    return closest.y - closest.x;
}

void fragment() {
    float t = TIME * speed;
    vec2 p = (UV - 0.5) * scale;
    p.x *= SCREEN_PIXEL_SIZE.y / SCREEN_PIXEL_SIZE.x;
    p += 0.26 * sin(p.yx * 1.9 + t);
    p += 0.074 * sin(p.yx * 5.3 - t * 1.3);

    // 波纹交界处聚光，在深水中逐渐减弱
    float gap = ripples(p, t);
    float light = exp(-focus * gap) * (1.0 - 0.34 * UV.y);
    float depth = UV.y + 0.22 * sin(p.x + t) + 0.15 * cos(1.6 * p.y);
    vec3 deep = vec3(0.015, 0.2, 0.54);
    vec3 water = mix(shallow, deep, smoothstep(-0.5, 1.52, depth));
    water += vec3(0.5, 1.0, 1.0) * (0.33 * exp(-3.5 * gap) + 0.56 * light);
    COLOR = vec4(water, 1.0);
}`
  },
  {
    file: 'pixels.gdshader',
    title: '像素波纹',
    code: `shader_type canvas_item;

uniform float rows : hint_range(8.0, 180.0, 1.0) = 58.0;
uniform float amplitude : hint_range(0.0, 0.16, 0.001) = 0.035;
uniform float speed : hint_range(0.0, 5.0, 0.01) = 1.6;
uniform float spacing : hint_range(0.0, 0.4, 0.01) = 0.09;

void fragment() {
    float t = TIME * speed;
    vec2 size = rows * vec2(SCREEN_PIXEL_SIZE.y / SCREEN_PIXEL_SIZE.x, 1.0);
    vec2 cell = UV * size;
    vec2 uv = (floor(cell) + 0.5) / size;
    uv += amplitude * sin(uv.yx * vec2(16.0, 10.0) + vec2(t, -t));
    vec4 pixel = texture(TEXTURE, clamp(uv, vec2(0.0), vec2(1.0)));

    // 没有输入纹理时，使用彩色干涉图案
    if (TEXTURE_PIXEL_SIZE == vec2(1.0) && pixel == vec4(1.0)) {
        float wave = sin(9.0 * uv.x + t) + cos(7.0 * uv.y - t);
        wave += sin(15.0 * length(uv - 0.5) - t);
        vec3 phase = vec3(0.0, 2.2, 4.1) + 1.5 * wave;
        pixel = vec4(0.55 + 0.45 * cos(phase), 1.0);
    }

    // 在像素之间留一圈暗边
    vec2 edge = abs(fract(cell) - 0.5);
    float gap = smoothstep(0.46 - spacing * 0.5, 0.54 - spacing * 0.5, max(edge.x, edge.y));
    COLOR = vec4(pixel.rgb * (1.0 - 0.8 * gap), pixel.a);
}`
  }
];
