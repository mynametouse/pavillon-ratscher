;; One output map of a layer of 3 × 3 weights, four cells at a time: what viz3/src/grund/baeume/netz_schnell.js runs (there as text, made by falte.mjs).
;; All places and widths in bytes. o: where the map goes (h rows of h numbers; up to three more are written after the last one), x: the place in the first input map under the first
;; cell's middle weight, g: nine weights per input map, kanal: from one input map to the next, zeile: from one row to the next, d: from one weight to the next along a row,
;; dz: the same across rows, schritt 1 or 2
(module
  (memory (import "e" "m") 1)
  (func (export "f") (param $o i32) (param $x i32) (param $g i32) (param $b f32) (param $ein i32) (param $h i32) (param $kanal i32) (param $zeile i32) (param $d i32) (param $dz i32) (param $schritt i32) (param $relu i32)
    (local $j i32) (local $e i32) (local $i i32) (local $p i32) (local $q i32) (local $w i32) (local $breit i32) (local $s v128)
    (local $a0 v128) (local $a1 v128) (local $a2 v128) (local $b0 v128) (local $b1 v128) (local $b2 v128) (local $c0 v128) (local $c1 v128) (local $c2 v128)
    (local.set $breit (i32.shl (local.get $h) (i32.const 2)))
    (loop $zeilen
      (local.set $s (f32x4.splat (local.get $b)))
      (local.set $i (i32.const 0))
      (loop $leer
        (v128.store (i32.add (local.get $o) (local.get $i)) (local.get $s))
        (br_if $leer (i32.lt_u (local.tee $i (i32.add (local.get $i) (i32.const 16))) (local.get $breit))))
      (local.set $e (i32.const 0)) (local.set $q (local.get $x)) (local.set $w (local.get $g))
      (loop $karten
        (local.set $a0 (v128.load32_splat (local.get $w))) (local.set $a1 (v128.load32_splat offset=4 (local.get $w))) (local.set $a2 (v128.load32_splat offset=8 (local.get $w)))
        (local.set $b0 (v128.load32_splat offset=12 (local.get $w))) (local.set $b1 (v128.load32_splat offset=16 (local.get $w))) (local.set $b2 (v128.load32_splat offset=20 (local.get $w)))
        (local.set $c0 (v128.load32_splat offset=24 (local.get $w))) (local.set $c1 (v128.load32_splat offset=28 (local.get $w))) (local.set $c2 (v128.load32_splat offset=32 (local.get $w)))
        (local.set $i (i32.const 0)) (local.set $p (local.get $q))
        (if (i32.eq (local.get $schritt) (i32.const 1))
          (then (loop $eins
            (v128.store (i32.add (local.get $o) (local.get $i))
              (f32x4.add (v128.load (i32.add (local.get $o) (local.get $i)))
              (f32x4.add (f32x4.add (f32x4.add
                (f32x4.mul (local.get $a0) (v128.load (i32.sub (i32.sub (local.get $p) (local.get $dz)) (local.get $d))))
                (f32x4.mul (local.get $a1) (v128.load (i32.sub (local.get $p) (local.get $dz)))))
                (f32x4.mul (local.get $a2) (v128.load (i32.add (i32.sub (local.get $p) (local.get $dz)) (local.get $d)))))
              (f32x4.add (f32x4.add (f32x4.add
                (f32x4.mul (local.get $b0) (v128.load (i32.sub (local.get $p) (local.get $d))))
                (f32x4.mul (local.get $b1) (v128.load (local.get $p))))
                (f32x4.mul (local.get $b2) (v128.load (i32.add (local.get $p) (local.get $d)))))
              (f32x4.add (f32x4.add
                (f32x4.mul (local.get $c0) (v128.load (i32.sub (i32.add (local.get $p) (local.get $dz)) (local.get $d))))
                (f32x4.mul (local.get $c1) (v128.load (i32.add (local.get $p) (local.get $dz)))))
                (f32x4.mul (local.get $c2) (v128.load (i32.add (i32.add (local.get $p) (local.get $dz)) (local.get $d)))))))))
            (local.set $p (i32.add (local.get $p) (i32.const 16)))
            (br_if $eins (i32.lt_u (local.tee $i (i32.add (local.get $i) (i32.const 16))) (local.get $breit)))))
          (else (loop $zwei
            (v128.store (i32.add (local.get $o) (local.get $i))
              (f32x4.add (v128.load (i32.add (local.get $o) (local.get $i)))
              (f32x4.add (f32x4.add (f32x4.add
                (f32x4.mul (local.get $a0) (call $jede (i32.sub (i32.sub (local.get $p) (local.get $dz)) (local.get $d))))
                (f32x4.mul (local.get $a1) (call $jede (i32.sub (local.get $p) (local.get $dz)))))
                (f32x4.mul (local.get $a2) (call $jede (i32.add (i32.sub (local.get $p) (local.get $dz)) (local.get $d)))))
              (f32x4.add (f32x4.add (f32x4.add
                (f32x4.mul (local.get $b0) (call $jede (i32.sub (local.get $p) (local.get $d))))
                (f32x4.mul (local.get $b1) (call $jede (local.get $p))))
                (f32x4.mul (local.get $b2) (call $jede (i32.add (local.get $p) (local.get $d)))))
              (f32x4.add (f32x4.add
                (f32x4.mul (local.get $c0) (call $jede (i32.sub (i32.add (local.get $p) (local.get $dz)) (local.get $d))))
                (f32x4.mul (local.get $c1) (call $jede (i32.add (local.get $p) (local.get $dz)))))
                (f32x4.mul (local.get $c2) (call $jede (i32.add (i32.add (local.get $p) (local.get $dz)) (local.get $d)))))))))
            (local.set $p (i32.add (local.get $p) (i32.const 32)))
            (br_if $zwei (i32.lt_u (local.tee $i (i32.add (local.get $i) (i32.const 16))) (local.get $breit))))))
        (local.set $q (i32.add (local.get $q) (local.get $kanal))) (local.set $w (i32.add (local.get $w) (i32.const 36)))
        (br_if $karten (i32.lt_u (local.tee $e (i32.add (local.get $e) (i32.const 1))) (local.get $ein))))
      (if (local.get $relu) (then
        (local.set $i (i32.const 0)) (local.set $s (f32x4.splat (f32.const 0)))
        (loop $nie
          (v128.store (i32.add (local.get $o) (local.get $i)) (f32x4.pmax (local.get $s) (v128.load (i32.add (local.get $o) (local.get $i)))))
          (br_if $nie (i32.lt_u (local.tee $i (i32.add (local.get $i) (i32.const 16))) (local.get $breit))))))
      (local.set $o (i32.add (local.get $o) (local.get $breit))) (local.set $x (i32.add (local.get $x) (i32.mul (local.get $zeile) (local.get $schritt))))
      (br_if $zeilen (i32.lt_u (local.tee $j (i32.add (local.get $j) (i32.const 1))) (local.get $h)))))
  ;; every other number of eight
  (func $jede (param $p i32) (result v128)
    (i8x16.shuffle 0 1 2 3 8 9 10 11 16 17 18 19 24 25 26 27 (v128.load (local.get $p)) (v128.load offset=16 (local.get $p)))))
