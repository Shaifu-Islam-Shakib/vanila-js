class Node {
  constructor(data) {
    this.data = data
    this.prev = null
    this.next = null
  }
}
class DoublyLinkList {
  constructor() {
    this.head = null
    this.tail = null
    this.size = 0
  }
  isEmpty() {
    return this.size === 0
  }
  getSize() {
    console.log(this.size)
  }
  getData() {
    return this.head
  }
  displayForward() {
    if (this.isEmpty()) {
      console.log('List is empty')
      return
    }
    let forward = 'Null ←'

    let current = this.head
    while (current) {
      forward += `[${current.data}] `
      forward += `${current.next ? ' <> ' : ' → NULL'}`
      current = current.next
    }
    console.log(forward)
  }
  insert_at_head(data) {
    const newNode = new Node(data)
    if (this.isEmpty()) {
      this.head = this.tail = newNode
    } else {
      newNode.next = this.head
      this.head.prev = newNode
      this.head = newNode
    }
    this.size++
  }
  insert_at_end(data) {
    const newNode = new Node(data)
    if (this.isEmpty()) {
      this.head = newNode
      this.tail = newNode
    }

    newNode.prev = this.tail
    this.tail.next = newNode
    this.tail = newNode
    this.size++
  }
  displayBackward() {
    if (this.isEmpty()) {
      console.log('List is empty')
      return
    }
    let backWard = 'Null ←'
    let current = this.head
    while (current) {
      backWard += `[${current.data}]`
      backWard += `${current.prev ? ' <> ' : ' → Null'}`
      current = current.prev
    }
    console.log(backWard)
  }
  deleteFromBeginning() {
    if (this.isEmpty()) {
      console.log('list is empty')
      return
    }
    console.log(this.head)
    if (this.head === this.tail) {
      this.head = null
      this.tail = null
    } else {
      this.head = this.head.next
      this.head.prev = null
    }
    this.size--
  }
  deleteFromEnd() {
    if (this.isEmpty()) {
      console.log('list is empty')
      return
    }
    console.log(this.head)
    if (this.head === this.tail) {
      this.head = null
      this.tail = null
    } else {
      this.tail = this.head.prev
      this.tail.next = null
    }
    this.size--
  }
  deleteNode(data) {
    if (this.isEmpty()) {
      console.log("List is empty");
      return false;
    }

    let current = this.head;

    // Find the node to delete
    while (current && current.data !== data) {
      //console.log(current)
      current = current.next;
    }

    if (!current) {
      console.log("Node not found");
      return false;
    }
    console.log('current ', current)
    if (current === this.head) {
      // Delete first node
      this.deleteFromBeginning();
    } else if (current === this.tail) {
      // Delete last node
      this.deleteFromEnd();
    } else {
      // Delete middle node
      console.log('current.prev.next ',current.prev.next  );
      console.log('current.next ',current.next  );
      console.log('current.next.prev ',current.next.prev  );
      console.log('current.prev ',current.prev  );
      current.prev.next = current.next;
      current.next.prev = current.prev;
      this.size--;
    }

    return true;
  }
}
const node = new DoublyLinkList()
node.insert_at_head(10)
node.insert_at_head(15)
node.insert_at_head(20)
node.insert_at_head(22)
node.insert_at_head(30)
node.insert_at_head(43)
//node.deleteFromBeginning()
//node.displayForward()
node.deleteNode(15)