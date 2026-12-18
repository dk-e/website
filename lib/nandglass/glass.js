// Glass OS and Star Drift, in Nandglass's own language.
const source = `app = 1
cursor = 0
redraw:
src = DESKTOP
dst = VIDEO
width = 20
rows = 200
call blit
if app = 0 goto present
src = ARCADE
if app = 1 goto window
src = PAINT
if app = 2 goto window
src = NOTES
window:
dst = 16869
width = 14
rows = 168
call blit
if app = 2 goto canvas
if app = 3 goto notebook
playing = 0
src = TITLE
call surface
present:
*PRESENT = 1
poll:
key = *KEY
if *ACK != 0 goto stationary
mx = *X
my = *Y
down = *BUTTON
*ACK = 1
stationary:
click = down - held
held = down
if key = 27 goto close
if click != 1 goto active
if mx < 71 goto launch
if mx < 280 goto active
if mx > 296 goto active
if my < 25 goto active
if my > 40 goto active
close:
app = 0
goto switch
launch:
if mx < 12 goto active
if mx > 60 goto active
if my < 26 goto active
app = 1
if my < 76 goto switch
app = 2
if my < 130 goto switch
app = 3
switch:
*KEY = 0
goto redraw
active:
if app = 1 goto arcade
if app = 2 goto paint
if app = 3 goto notes
goto consume
arcade:
if playing = 1 goto flight
if key = 32 goto start
if key = 13 goto start
if click != 1 goto consume
if mx < 138 goto consume
if mx > 245 goto consume
if my < 123 goto consume
if my > 144 goto consume
start:
playing = 1
lane = 5
rock = 5
alt = 16
score = 0
speed = 3
last = *TICK
*KEY = 0
goto render
flight:
if key = 37 goto left
if key = 65 goto left
if key = 39 goto right
if key = 68 goto right
if click != 1 goto clock
if mx < 192 goto left
right:
if lane >= 11 goto consume
lane = lane + 1
goto moved
left:
if lane <= 0 goto consume
lane = lane - 1
moved:
*KEY = 0
goto render
clock:
if key != 0 goto consume
if last = *TICK goto poll
last = *TICK
alt = alt + speed
if alt < 98 goto render
if alt >= 117 goto passed
if lane = rock goto crash
goto render
passed:
alt = 16
score = score + 1
if score < 100 goto nextRock
score = 0
nextRock:
rock = lane
if speed >= 9 goto render
speed = speed + 1
render:
src = SPACE
call surface
dst = 17270 + rock
offset = alt
offsetLoop:
dst = dst + 20
offset = offset - 1
if offset > 0 goto offsetLoop
src = ROCK
width = 1
rows = 10
call blit
src = SHIP
dst = 19410 + lane
rows = 13
call blit
number = 17372
goto points
crash:
playing = 0
src = OVER
call surface
number = 18496
points:
ones = score
tens = 0
divide:
if ones < 10 goto drawScore
ones = ones - 10
tens = tens + 1
goto divide
drawScore:
digit = tens
dst = number
call decimal
digit = ones
dst = number + 1
call decimal
goto present
decimal:
digit = digit + digit
digit = digit + digit
src = DIGITS + digit + digit
width = 1
rows = 8
call blit
return decimal

paint:
if key = 67 goto clear
if down = 0 goto consume
if mx < 96 goto poll
if mx >= 288 goto poll
if my < 44 goto poll
if my >= 172 goto poll
col = mx - 96
row = my - 44
ptr = PAPER
pixel = 17270
findWord:
if col < 16 goto findRow
ptr = ptr + 1
pixel = pixel + 1
col = col - 16
goto findWord
findRow:
if row = 0 goto ink
ptr = ptr + 12
pixel = pixel + 20
row = row - 1
goto findRow
ink:
mask = MASKS + col
if down = 2 goto erase
*ptr = *ptr | *mask
goto mark
erase:
inverse = 0 - *mask - 1
*ptr = *ptr & inverse
mark:
*pixel = *ptr
goto present
clear:
*KEY = 0
ptr = PAPER
wipe:
*ptr = 0
ptr = ptr + 1
if ptr < END_PAPER goto wipe
canvas:
src = PAPER
call surface
goto present

notes:
if key = 0 goto poll
if key = 8 goto back
if cursor >= 360 goto consume
if key = 13 goto newline
if key < 32 goto consume
if key > 126 goto consume
call position
call glyph
cursor = cursor + 1
goto refresh
newline:
call position
cursor = cursor + 24 - column
goto refresh
back:
if cursor = 0 goto consume
cursor = cursor - 1
key = 32
call position
call glyph
refresh:
*KEY = 0
notebook:
src = BOOK
call surface
if cursor >= 360 goto present
call position
pixel = pixel + 140
if side = 1 goto rightCaret
*pixel = *pixel | 126
goto present
rightCaret:
*pixel = *pixel | 32256
goto present
position:
ptr = BOOK + 24
pixel = 17310
column = cursor
locate:
if column < 24 goto inRow
column = column - 24
ptr = ptr + 96
pixel = pixel + 160
goto locate
inRow:
side = column
pair:
if side < 2 goto located
side = side - 2
ptr = ptr + 1
pixel = pixel + 1
goto pair
located:
return position
glyph:
letter = key - 32
letter = letter + letter
letter = letter + letter
src = FONT + letter + letter
keep = 0 - 256
if side = 0 goto stamp
src = RIGHT_FONT + letter + letter
keep = 255
stamp:
n = 8
copyLetter:
*ptr = *ptr & keep | *src
ptr = ptr + 12
src = src + 1
n = n - 1
if n > 0 goto copyLetter
return glyph
consume:
if key = 0 goto poll
*KEY = 0
goto poll

surface:
dst = 17270
width = 12
rows = 128
call blit
return surface
blit:
remaining = width
copy:
*dst = *src
src = src + 1
dst = dst + 1
remaining = remaining - 1
if remaining > 0 goto copy
dst = dst + 20 - width
rows = rows - 1
if rows > 0 goto blit
return blit
`;

export default source;
