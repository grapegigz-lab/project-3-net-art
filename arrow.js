let flock;
let obstacles = [];

function setup() {
  const canvas = createCanvas(800, 360);
  canvas.parent('canvas-wrap');

  flock = new Flock();
  for (let i = 0; i < 100; i++) {
    flock.addBoid(new Boid(random(width), random(height)));
  }

  for (let i = 0; i < 5; i++) {
    obstacles.push({
      pos: createVector(random(width), random(height)),
      radius: random(24, 68),
    });
  }
}

function draw() {
  background(10, 75, 29);

  noStroke();
  for (let i = 0; i < obstacles.length; i++) {
    const obstacle = obstacles[i];
    fill(255, 115, 105, 180);
    ellipse(obstacle.pos.x, obstacle.pos.y, obstacle.radius * 2);
  }

  flock.run(obstacles);
}

function mouseDragged() {
  flock.addBoid(new Boid(mouseX, mouseY));
}

function Flock() {
  this.boids = [];
}

Flock.prototype.run = function(obstacles) {
  for (let i = 0; i < this.boids.length; i++) {
    this.boids[i].run(this.boids, obstacles);
  }
};

Flock.prototype.addBoid = function(b) {
  this.boids.push(b);
};

function Boid(x, y) {
  this.acceleration = createVector(0, 0);
  this.velocity = createVector(random(-1, 1), random(-1, 1));
  this.position = createVector(x, y);
  this.r = 4.0;
  this.maxspeed = 5;
  this.maxspeed2 = 15;
  this.maxforce = 3.0;
}

Boid.prototype.run = function(boids, obstacles) {
  this.flock(boids);
  if (obstacles && obstacles.length) {
    this.applyForce(this.avoidObstacles(obstacles));
  }
  this.update();
  this.borders();
  this.render();
};

Boid.prototype.applyForce = function(force) {
  this.acceleration.add(force);
};

Boid.prototype.flock = function(boids) {
  let sep = this.separate(boids);
  let ali = this.align(boids);
  let coh = this.cohesion(boids);

  sep.mult(1.5);
  ali.mult(1.0);
  coh.mult(1.0);

  this.applyForce(sep);
  this.applyForce(ali);
  this.applyForce(coh);
};

Boid.prototype.update = function() {
  this.velocity.add(this.acceleration);
  this.velocity.limit(this.maxspeed);
  this.position.add(this.velocity);
  this.acceleration.mult(0);
};

Boid.prototype.seek = function(target) {
  let desired = p5.Vector.sub(target, this.position);
  desired.normalize();
  desired.mult(this.maxspeed);
  let steer = p5.Vector.sub(desired, this.velocity);
  steer.limit(this.maxforce);
  return steer;
};

Boid.prototype.render = function() {
  let theta = this.velocity.heading() + radians(90);
  fill(220, 240, 235);
  stroke(50, 200, 180);
  strokeWeight(1.5);
  push();
  translate(this.position.x, this.position.y);
  rotate(theta);
  beginShape();
  vertex(0, -this.r * 2);
  vertex(-this.r, this.r * 2);
  vertex(this.r, this.r * 2);
  endShape(CLOSE);
  pop();
};

Boid.prototype.borders = function() {
  if (this.position.x < -this.r) this.position.x = width + this.r;
  if (this.position.y < -this.r) this.position.y = height + this.r;
  if (this.position.x > width + this.r) this.position.x = -this.r;
  if (this.position.y > height + this.r) this.position.y = -this.r;
};

Boid.prototype.separate = function(boids) {
  let desiredseparation = 30.0;
  let steer = createVector(0, 0);
  let count = 0;

  for (let i = 0; i < boids.length; i++) {
    let d = p5.Vector.dist(this.position, boids[i].position);
    if (d > 0 && d < desiredseparation) {
      let diff = p5.Vector.sub(this.position, boids[i].position);
      diff.normalize();
      diff.div(d);
      steer.add(diff);
      count++;
    }
  }

  if (count > 0) {
    steer.div(count);
  }

  if (steer.mag() > 0) {
    steer.normalize();
    steer.mult(this.maxspeed2);
    steer.sub(this.velocity);
    steer.limit(this.maxforce);
  }
  return steer;
};

Boid.prototype.align = function(boids) {
  let neighbordist = 100;
  let sum = createVector(0, 0);
  let count = 0;

  for (let i = 0; i < boids.length; i++) {
    let d = p5.Vector.dist(this.position, boids[i].position);
    if (d > 0 && d < neighbordist) {
      sum.add(boids[i].velocity);
      count++;
    }
  }

  if (count > 0) {
    sum.div(count);
    sum.normalize();
    sum.mult(this.maxspeed);
    let steer = p5.Vector.sub(sum, this.velocity);
    steer.limit(this.maxforce);
    return steer;
  } else {
    return createVector(0, 0);
  }
};

Boid.prototype.cohesion = function(boids) {
  let neighbordist = 100;
  let sum = createVector(0, 0);
  let count = 0;

  for (let i = 0; i < boids.length; i++) {
    let d = p5.Vector.dist(this.position, boids[i].position);
    if (d > 0 && d < neighbordist) {
      sum.add(boids[i].position);
      count++;
    }
  }

  if (count > 0) {
    sum.div(count);
    return this.seek(sum);
  } else {
    return createVector(0, 0);
  }
};

Boid.prototype.avoidObstacles = function(obstacles) {
  let avoidanceForce = createVector(0, 0);

  for (let i = 0; i < obstacles.length; i++) {
    let obstacle = obstacles[i];
    let desired = p5.Vector.sub(this.position, obstacle.pos);
    let d = desired.mag();
    if (d < obstacle.radius + this.r + 10) {
      desired.normalize();
      desired.mult(this.maxspeed2);
      avoidanceForce.add(desired);
    }
  }

  avoidanceForce.limit(this.maxforce * 1.5);
  return avoidanceForce;
};
